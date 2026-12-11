import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { FlatList } from 'react-native';

import { ListRow, Loading, Message, Screen } from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { shabadsWithLabel } from '@/lib/db/content';
import { isSourceId, SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

type Kind = 'raag' | 'author' | 'bani';

function isKind(value: unknown): value is Kind {
  return value === 'raag' || value === 'author' || value === 'bani';
}

export default function LabelShabadsScreen() {
  const router = useRouter();
  const { content } = useAppData();
  const params = useLocalSearchParams<{ source: string; kind: string; id: string; title?: string }>();
  const source = isSourceId(params.source) ? params.source : null;
  const kind = isKind(params.kind) ? params.kind : null;
  const labelId = Number.parseInt(params.id, 10);
  const isValid = source !== null && kind !== null && Number.isInteger(labelId);

  const shabads = useAsync(isValid ? `label:${source}:${kind}:${labelId}` : null, () =>
    shabadsWithLabel(content, source ?? 'sggs', kind ?? 'raag', labelId),
  );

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
