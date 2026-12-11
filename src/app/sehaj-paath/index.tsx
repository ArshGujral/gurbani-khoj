/** Sehaj Paath: start a paath, see those in progress or completed, and carry on from the ang where you stopped. */
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Button, Card, Loading, Message, Screen, Segmented, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { createSehajPaath, deleteSehajPaath, LAST_SGGS_ANG, listSehajPaaths, type SehajPaathFilter } from '@/lib/db/sehaj-paath';
import { askText, confirmAction, notify } from '@/lib/dialogs';
import { useAppData } from '@/providers/app-data';

const FILTERS = [
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'all', label: 'All' },
] as const satisfies readonly { value: SehajPaathFilter; label: string }[];

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export default function SehajPaathScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAppData();
  const [filter, setFilter] = useState<SehajPaathFilter>('in-progress');
  const paaths = useAsync(`sehaj:${filter}`, () => listSehajPaaths(user, filter));
  const { reload } = paaths;
  useFocusEffect(useCallback(() => reload(), [reload]));

  const open = (id: number) => router.push({ pathname: '/sehaj-paath/[id]', params: { id: String(id) } });

  const start = async () => {
    const name = await askText('New Sehaj Paath', 'Give it a name (for example, the family member or occasion).', '');
    if (name === null) return;
    try {
      open(await createSehajPaath(user, name));
    } catch (e) {
      notify('Could not start', errorText(e));
    }
  };

  const remove = async (id: number, name: string) => {
    if (!(await confirmAction('Delete this Sehaj Paath?', `"${name}" and its place will be removed.`, 'Delete'))) return;
    deleteSehajPaath(user, id).then(reload, (e: unknown) => notify('Could not delete', errorText(e)));
  };

  const body = () => {
    if (paaths.error) return <Message isError title="Could not load Sehaj Paaths" detail={paaths.error} />;
    if (!paaths.data) return <Loading />;
    if (paaths.data.length === 0) return <Message title="No Sehaj Paath here" detail="Start one and the app remembers which ang you reached." />;
    return (
      <FlatList
        data={paaths.data}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const percent = Math.round((item.current_ang / LAST_SGGS_ANG) * 100);
          return (
            <Card style={styles.card}>
              <Txt kind="label">{item.name}</Txt>
              <Txt kind="caption">
                {item.completed_at
                  ? `Completed ${new Date(item.completed_at).toLocaleDateString()}`
                  : `Ang ${item.current_ang} of ${LAST_SGGS_ANG} · ${percent}% · started ${new Date(item.started_at).toLocaleDateString()}`}
              </Txt>
              <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
                <View style={[styles.barFill, { width: `${percent}%`, backgroundColor: theme.accent }]} />
              </View>
              <View style={styles.row}>
                <Button label={item.completed_at ? 'Open' : 'Continue'} onPress={() => open(item.id)} />
                <Button kind="quiet" label="Delete" onPress={() => remove(item.id, item.name)} />
              </View>
            </Card>
          );
        }}
      />
    );
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Segmented options={FILTERS} value={filter} onChange={setFilter} />
        <Button label="New Sehaj Paath" onPress={start} />
      </View>
      {body()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { padding: Spacing.three, gap: Spacing.two },
  list: { padding: Spacing.three, gap: Spacing.three },
  card: { gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.two },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6 },
});
