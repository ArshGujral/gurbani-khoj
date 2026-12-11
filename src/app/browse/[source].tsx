import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Button, ListRow, Loading, Message, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { listLabels } from '@/lib/db/content';
import { isSourceId, SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

type Kind = 'raag' | 'author' | 'bani';

const KINDS = [
  { value: 'raag', label: 'Raag' },
  { value: 'author', label: 'Writer' },
  { value: 'bani', label: 'Bani' },
] as const satisfies readonly { value: Kind; label: string }[];

export default function BrowseScreen() {
  const router = useRouter();
  const { content } = useAppData();
  const params = useLocalSearchParams<{ source: string }>();
  const source = isSourceId(params.source) ? params.source : null;
  const [kind, setKind] = useState<Kind>('raag');
  const labels = useAsync(source ? `labels:${source}:${kind}` : null, () => listLabels(content, source ?? 'sggs', kind));

  if (!source) return <Message isError title="Unknown granth" />;

  const body = () => {
    if (labels.error) return <Message isError title="Could not load" detail={labels.error} />;
    if (!labels.data) return <Loading />;
    if (labels.data.length === 0) return <Message title="Nothing to browse here" detail="Try another tab, or read page by page." />;
    return (
      <FlatList
        data={labels.data}
        keyExtractor={(l) => String(l.id)}
        renderItem={({ item }) => (
          <ListRow
            title={item.text}
            subtitle={`${item.lines} lines`}
            isGurmukhi
            onPress={() => router.push({ pathname: '/browse/label', params: { source, kind, id: String(item.id), title: item.text } })}
          />
        )}
      />
    );
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: SOURCE_NAMES[source].short }} />
      <View style={styles.header}>
        <Segmented options={KINDS} value={kind} onChange={setKind} />
        <Button
          kind="quiet"
          label={`Read from ${SOURCE_NAMES[source].pageWord.toLowerCase()} 1`}
          onPress={() => router.push({ pathname: '/ang/[source]/[ang]', params: { source, ang: '1' } })}
        />
      </View>
      {body()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: Spacing.three, gap: Spacing.two },
});
