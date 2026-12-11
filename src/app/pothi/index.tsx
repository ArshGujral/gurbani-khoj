/** Compiled Hymns (pothi): the reader's own banis made of shabads they chose. */
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Button, ListRow, Loading, Message, Screen, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { createPothiBani, listPothiBanis } from '@/lib/db/pothi';
import { askText, notify } from '@/lib/dialogs';
import { useAppData } from '@/providers/app-data';

export default function PothiScreen() {
  const router = useRouter();
  const { user } = useAppData();
  const banis = useAsync('pothi', () => listPothiBanis(user));
  const { reload } = banis;
  useFocusEffect(useCallback(() => reload(), [reload]));

  const create = async () => {
    const name = await askText('Create bani', 'Name of the new compiled bani', '');
    if (name === null) return;
    try {
      const id = await createPothiBani(user, name);
      router.push({ pathname: '/pothi/[id]', params: { id: String(id) } });
    } catch (e) {
      notify('Could not create', e instanceof Error ? e.message : String(e));
    }
  };

  const body = () => {
    if (banis.error) return <Message isError title="Could not load compiled banis" detail={banis.error} />;
    if (!banis.data) return <Loading />;
    if (banis.data.length === 0) {
      return <Message title="No compiled banis yet" detail="Create one, then add shabads to it with ＋ on any shabad." />;
    }
    return (
      <FlatList
        data={banis.data}
        keyExtractor={(b) => String(b.id)}
        renderItem={({ item }) => (
          <ListRow
            title={item.name}
            subtitle={`${item.count} shabad${item.count === 1 ? '' : 's'}`}
            onPress={() => router.push({ pathname: '/pothi/[id]', params: { id: String(item.id) } })}
          />
        )}
      />
    );
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Txt kind="caption" style={styles.grow}>
          Gather the shabads you read or sing together, in your own order.
        </Txt>
        <Button label="Create bani" onPress={create} />
      </View>
      {body()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three },
  grow: { flex: 1 },
});
