/** Adds a shabad to a compiled bani: pick one, or create a new bani for it. */
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { GurbaniText } from '@/components/gurbani-text';
import { Button, Card, ListRow, Loading, Message, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { addToPothi, createPothiBani, listPothiBanis } from '@/lib/db/pothi';
import { askText, notify } from '@/lib/dialogs';
import { isSourceId } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

export default function AddToPothiScreen() {
  const router = useRouter();
  const { user } = useAppData();
  const params = useLocalSearchParams<{ source: string; id: string; line?: string; gurmukhi?: string }>();
  const source = isSourceId(params.source) ? params.source : null;
  const banis = useAsync('pothi-add', () => listPothiBanis(user));

  if (!source || !params.id) return <Message isError title="Nothing to add" />;
  const entry = { source, shabadId: params.id, lineId: Number(params.line) || 0, gurmukhi: params.gurmukhi ?? '' };

  const addTo = (baniId: number, name: string) => {
    addToPothi(user, baniId, entry).then(
      () => {
        notify('Added', `The shabad is now in "${name}".`);
        router.back();
      },
      (e: unknown) => notify('Could not add', e instanceof Error ? e.message : String(e)),
    );
  };
  const createAndAdd = async () => {
    const name = await askText('Create bani', 'Name of the new compiled bani', '');
    if (name === null) return;
    try {
      addTo(await createPothiBani(user, name), name.trim());
    } catch (e) {
      notify('Could not create', e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <Screen>
      <Card style={styles.card}>
        <GurbaniText line={entry.gurmukhi} />
      </Card>
      <View style={styles.pad}>
        <Button label="Create a new bani with this shabad" onPress={createAndAdd} />
      </View>
      <SectionTitle>Or add to</SectionTitle>
      {banis.error ? <Message isError title="Could not load compiled banis" detail={banis.error} /> : null}
      {!banis.data ? (
        <Loading />
      ) : (
        <FlatList
          data={banis.data}
          keyExtractor={(b) => String(b.id)}
          renderItem={({ item }) => <ListRow title={item.name} subtitle={`${item.count} shabads`} onPress={() => addTo(item.id, item.name)} />}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { margin: Spacing.three },
  pad: { paddingHorizontal: Spacing.three },
});
