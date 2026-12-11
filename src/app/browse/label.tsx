import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { FlatList } from 'react-native';

import { ListRow, Loading, Message, Screen } from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { findLabel, shabadsWithLabel } from '@/lib/db/content';
import { isSourceId, SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

type Kind = 'raag' | 'author' | 'bani';

function isKind(value: unknown): value is Kind {
  return value === 'raag' || value === 'author' || value === 'bani';
}

export default function LabelShabadsScreen() {
  const router = useRouter();
  const { content } = useAppData();
  // a label arrives by id (from Browse) or by its exact text (from the home screen tiles)
  const params = useLocalSearchParams<{ source: string; kind: string; id?: string; name?: string; title?: string }>();
  const source = isSourceId(params.source) ? params.source : null;
  const kind = isKind(params.kind) ? params.kind : null;
  const labelId = params.id ? Number.parseInt(params.id, 10) : null;
  const isValid = source !== null && kind !== null && (Number.isInteger(labelId) || Boolean(params.name));

  const shabads = useAsync(isValid ? `label:${source}:${kind}:${labelId ?? params.name}` : null, async () => {
    const id = labelId ?? (await findLabel(content, source ?? 'sggs', kind ?? 'raag', params.name ?? ''))?.id;
    if (id === undefined || id === null || !Number.isInteger(id)) throw new Error('This bani is not in the database');
    return shabadsWithLabel(content, source ?? 'sggs', kind ?? 'raag', id);
  });

  if (!isValid || !source) return <Message isError title="Nothing to show" />;
  if (shabads.error) return <Message isError title="Could not load" detail={shabads.error} />;
  if (!shabads.data) return <Loading />;

  return (
    <Screen>
      <Stack.Screen options={{ title: params.title ?? 'Shabads' }} />
      <FlatList
        data={shabads.data}
        keyExtractor={(s) => String(s.id)}
        ListEmptyComponent={<Message title="No shabads" />}
        renderItem={({ item }) => (
          <ListRow
            title={item.gurmukhi}
            subtitle={`${SOURCE_NAMES[source].pageWord} ${item.ang}`}
            isGurmukhi
            onPress={() => router.push({ pathname: '/shabad/[source]/[id]', params: { source, id: item.shabad_id, line: String(item.id) } })}
          />
        )}
      />
    </Screen>
  );
}
