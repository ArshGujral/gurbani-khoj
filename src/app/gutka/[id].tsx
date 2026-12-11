import { useKeepAwake } from 'expo-keep-awake';
import { Stack, useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { GurbaniText } from '@/components/gurbani-text';
import { Loading, Message, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { getGutkaBani, getGutkaLines } from '@/lib/db/content';
import { useAppData } from '@/providers/app-data';

function KeepAwake() {
  useKeepAwake();
  return null;
}

export default function BaniScreen() {
  const { content, settings } = useAppData();
  const { id } = useLocalSearchParams<{ id: string }>();
  const baniId = Number.parseInt(id, 10);

  const bani = useAsync(Number.isInteger(baniId) ? `bani:${baniId}` : null, async () => {
    const [info, lines] = await Promise.all([getGutkaBani(content, baniId), getGutkaLines(content, baniId)]);
    return { info, lines };
  });

  if (!Number.isInteger(baniId)) return <Message isError title="Unknown bani" />;
  if (bani.error) return <Message isError title="Could not load bani" detail={bani.error} />;
  if (!bani.data) return <Loading />;
  if (!bani.data.info) return <Message title="Bani not found" />;

  return (
    <Screen>
      {settings.keepScreenOn ? <KeepAwake /> : null}
      <Stack.Screen options={{ title: bani.data.info.name_en }} />
      <FlatList
        data={bani.data.lines}
        keyExtractor={(l) => String(l.line_order)}
        initialNumToRender={30}
        renderItem={({ item }) => (
          <View style={item.heading === 1 ? styles.heading : styles.line}>
            <GurbaniText line={item.gurmukhi} isHeading={item.heading === 1} />
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: Spacing.three, paddingTop: Spacing.four, paddingBottom: Spacing.two },
  line: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.one },
});
