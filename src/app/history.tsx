import { Stack, useRouter } from 'expo-router';
import { Alert, Pressable } from 'react-native';

import { ListRow, Loading, Message, Screen, SectionTitle, Txt } from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listSearchHistory, listShabadHistory, purgeHistory } from '@/lib/db/user';
import { isSourceId, SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

function when(iso: string): string {
  return new Date(iso).toLocaleString();
}

export default function HistoryScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user, updateSettings } = useAppData();
  const history = useAsync('history', async () => {
    const [searches, shabads] = await Promise.all([listSearchHistory(user), listShabadHistory(user)]);
    return { searches, shabads };
  });

  const confirmClear = () =>
    Alert.alert('Clear history?', 'Your recent searches and viewed shabads will be removed. Saved shabads stay.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => purgeHistory(user).then(history.reload, (e: unknown) => Alert.alert('Could not clear', String(e))),
      },
    ]);

  const header = (
    <Stack.Screen
      options={{
        headerRight: () => (
          <Pressable accessibilityRole="button" onPress={confirmClear} hitSlop={8}>
            <Txt color={theme.danger}>Clear</Txt>
          </Pressable>
        ),
      }}
    />
  );

  if (history.error) return <Message isError title="Could not load history" detail={history.error} />;
  if (!history.data) return <Loading />;
  const { searches, shabads } = history.data;
  if (searches.length === 0 && shabads.length === 0) return <Message title="No history yet" />;

  return (
    <Screen scroll>
      {header}
      {shabads.length > 0 ? <SectionTitle>Shabads</SectionTitle> : null}
      {shabads.map((s) =>
        isSourceId(s.source) ? (
          <ListRow
            key={`${s.source}:${s.shabad_id}`}
            title={s.gurmukhi}
            subtitle={`${SOURCE_NAMES[s.source].short} · ${when(s.viewed_at)}`}
            isGurmukhi
            onPress={() => router.push({ pathname: '/shabad/[source]/[id]', params: { source: s.source, id: s.shabad_id, line: String(s.line_id) } })}
          />
        ) : null,
      )}
      {searches.length > 0 ? <SectionTitle>Searches</SectionTitle> : null}
      <>
        {searches.map((s) => (
          <ListRow
            key={s.id}
            title={s.text}
            subtitle={`${s.mode} · ${when(s.searched_at)}`}
            onPress={() => {
              updateSettings({ searchMode: s.mode === 'words' || s.mode === 'ang' ? s.mode : 'first-letters' });
              router.navigate({ pathname: '/', params: { q: s.text } });
            }}
          />
        ))}
      </>
    </Screen>
  );
}
