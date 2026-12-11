/** One compiled bani: read all its shabads in order, or edit (rename, reorder, remove). */
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { GurbaniText, ShabadLineView } from '@/components/gurbani-text';
import { KeepAwake } from '@/components/keep-awake';
import { Reader } from '@/components/reader';
import { Button, Card, Loading, Message, Screen, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { getShabad, type ShabadLine } from '@/lib/db/content';
import { deletePothiBani, getPothiBani, listPothiEntries, movePothiEntry, removePothiEntry, renamePothiBani, type PothiEntry } from '@/lib/db/pothi';
import { askText, confirmAction, notify } from '@/lib/dialogs';
import { SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function EntryEditor({ entries, baniId, onChanged }: { entries: readonly PothiEntry[]; baniId: number; onChanged: () => void }) {
  const { user } = useAppData();
  const theme = useTheme();
  const act = (work: Promise<void>) => work.then(onChanged, (e: unknown) => notify('Could not change the bani', errorText(e)));
  return (
    <FlatList
      data={entries}
      keyExtractor={(e) => String(e.id)}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<Message title="No shabads yet" detail="Open any shabad and tap ＋ to add it here." />}
      renderItem={({ item }) => (
        <Card style={styles.card}>
          <GurbaniText line={item.gurmukhi} />
          <Txt kind="label" color={theme.accentText}>
            {SOURCE_NAMES[item.source].short}
          </Txt>
          <View style={styles.row}>
            <Button kind="quiet" label="↑" onPress={() => act(movePothiEntry(user, baniId, item.id, -1))} />
            <Button kind="quiet" label="↓" onPress={() => act(movePothiEntry(user, baniId, item.id, 1))} />
            <Button kind="quiet" label="Remove" onPress={() => act(removePothiEntry(user, item.id))} />
          </View>
        </Card>
      )}
    />
  );
}

type Row = ShabadLine & { isFirstOfShabad: boolean };

export default function PothiBaniScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { content, user, settings } = useAppData();
  const params = useLocalSearchParams<{ id: string }>();
  const baniId = Number.parseInt(params.id, 10);
  const [isEditing, setEditing] = useState(false);

  const bani = useAsync(Number.isInteger(baniId) ? `pothi:${baniId}` : null, async () => {
    const [info, entries] = await Promise.all([getPothiBani(user, baniId), listPothiEntries(user, baniId)]);
    const shabads = await Promise.all(entries.map((e) => getShabad(content, e.source, e.shabad_id)));
    const lines: Row[] = shabads.flatMap((s) => s.map((l, i) => ({ ...l, isFirstOfShabad: i === 0 })));
    return { info, entries, lines };
  });

  if (!Number.isInteger(baniId)) return <Message isError title="Unknown bani" />;
  if (bani.error) return <Message isError title="Could not load the bani" detail={bani.error} />;
  if (!bani.data) return <Loading />;
  const { info, entries, lines } = bani.data;
  if (!info) return <Message title="This bani was deleted" />;

  const rename = async () => {
    const name = await askText('Rename bani', 'New name', info.name);
    if (name === null) return;
    renamePothiBani(user, baniId, name).then(bani.reload, (e: unknown) => notify('Could not rename', errorText(e)));
  };
  const remove = async () => {
    if (!(await confirmAction('Delete this bani?', `"${info.name}" will be removed. The shabads stay in the granths.`, 'Delete'))) return;
    deletePothiBani(user, baniId).then(() => router.back(), (e: unknown) => notify('Could not delete', errorText(e)));
  };

  const editButton = (
    <Pressable accessibilityRole="button" onPress={() => setEditing(!isEditing)} hitSlop={8}>
      <Txt color={theme.accentText}>{isEditing ? 'Done' : 'Edit'}</Txt>
    </Pressable>
  );

  return (
    <Screen>
      {settings.keepScreenOn ? <KeepAwake /> : null}
      <Stack.Screen options={{ title: info.name, headerRight: () => editButton }} />
      {isEditing ? (
        <View style={styles.fill}>
          <View style={styles.row}>
            <Button kind="quiet" label="Rename" onPress={rename} />
            <Button kind="quiet" label="Delete bani" onPress={remove} />
          </View>
          <EntryEditor entries={entries} baniId={baniId} onChanged={bani.reload} />
        </View>
      ) : lines.length === 0 ? (
        <Message title="No shabads yet" detail="Open any shabad and tap ＋ to add it here." />
      ) : (
        <Reader
          lines={lines}
          renderLine={(line) => (
            <View style={line.isFirstOfShabad ? [styles.divider, { borderTopColor: theme.border }] : undefined}>
              <ShabadLineView line={line} isHighlighted={false} />
            </View>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: Spacing.three, gap: Spacing.three },
  card: { gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.two },
  divider: { borderTopWidth: 1, marginTop: Spacing.two },
});
