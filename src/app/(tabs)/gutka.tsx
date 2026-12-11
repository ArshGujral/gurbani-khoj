import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, ListRow, Loading, Message, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listGutkaBanis, type GutkaBani } from '@/lib/db/content';
import { useAppData } from '@/providers/app-data';

/** Banis in the reader's own order (Sunder Gutka "Customize Bani Order"); banis not yet ordered keep their place after. */
function applyOrder(banis: readonly GutkaBani[], order: readonly number[]): GutkaBani[] {
  const rank = new Map(order.map((id, index) => [id, index]));
  return [...banis].sort((a, b) => (rank.get(a.id) ?? order.length + banis.indexOf(a)) - (rank.get(b.id) ?? order.length + banis.indexOf(b)));
}

export default function GutkaScreen() {
  const theme = useTheme();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const params = useLocalSearchParams<{ edit?: string }>();
  const { content, settings, updateSettings } = useAppData();
  const banis = useAsync('gutka', () => listGutkaBanis(content));
  const [isEditing, setEditing] = useState(params.edit === '1');

  const move = (ordered: readonly GutkaBani[], index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= ordered.length) return;
    const ids = ordered.map((b) => b.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    updateSettings({ baniOrder: ids });
  };

  const body = () => {
    if (banis.error) return <Message isError title="Could not load banis" detail={banis.error} />;
    if (!banis.data) return <Loading />;
    const ordered = applyOrder(banis.data, settings.baniOrder);
    const sections = isEditing
      ? [{ title: 'Move banis up or down', data: ordered }]
      : [
          { title: 'Nitnem', data: ordered.filter((b) => b.nitnem === 1) },
          { title: 'More banis', data: ordered.filter((b) => b.nitnem !== 1) },
        ];
    return (
      <SectionList
        sections={sections}
        contentContainerStyle={{ paddingBottom: Spacing.three + tabBarSpace }}
        keyExtractor={(b) => String(b.id)}
        renderSectionHeader={({ section }) => (
          <Txt kind="label" style={[styles.section, { backgroundColor: theme.background }]}>
            {section.title}
          </Txt>
        )}
        renderItem={({ item, index }) => (
          <ListRow
            title={item.name_pa}
            subtitle={item.name_en}
            isGurmukhi
            onPress={isEditing ? undefined : () => router.push({ pathname: '/gutka/[id]', params: { id: String(item.id) } })}
            right={
              isEditing ? (
                <View style={styles.moves}>
                  <Button kind="quiet" label="↑" onPress={() => move(ordered, index, -1)} />
                  <Button kind="quiet" label="↓" onPress={() => move(ordered, index, 1)} />
                </View>
              ) : undefined
            }
          />
        )}
      />
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Txt kind="title" style={styles.title}>
          Sunder Gutka
        </Txt>
        <View style={styles.moves}>
          {isEditing && settings.baniOrder.length > 0 ? <Button kind="quiet" label="Reset" onPress={() => updateSettings({ baniOrder: [] })} /> : null}
          <Button kind="quiet" label={isEditing ? 'Done' : 'Order'} onPress={() => setEditing(!isEditing)} />
        </View>
      </View>
      {body()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  title: { fontSize: 30, lineHeight: 36 },
  section: { paddingHorizontal: Spacing.three, paddingTop: Spacing.four, paddingBottom: Spacing.two },
  moves: { flexDirection: 'row', gap: Spacing.one },
});
