import { useKeepAwake } from 'expo-keep-awake';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, View } from 'react-native';

import { ShabadLineView } from '@/components/gurbani-text';
import { Button, Loading, Message, Screen, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { getShabad, type ShabadLine } from '@/lib/db/content';
import { addFavorite, isFavorite, recordShabadView, removeFavorite } from '@/lib/db/user';
import { plainLine } from '@/lib/gurmukhi/display';
import { isSourceId, SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

function KeepAwake() {
  useKeepAwake();
  return null;
}

function headerLine(first: ShabadLine): string {
  return [first.raag, first.author, `${SOURCE_NAMES[first.source].pageWord} ${first.ang}`].filter(Boolean).join(' · ');
}

export default function ShabadScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { content, user, settings } = useAppData();
  const params = useLocalSearchParams<{ source: string; id: string; line?: string }>();
  const source = isSourceId(params.source) ? params.source : null;
  const highlightId = params.line ? Number(params.line) : null;
  const [isSaved, setIsSaved] = useState(false);
  const listRef = useRef<FlatList<ShabadLine>>(null);

  const shabad = useAsync(source ? `${source}:${params.id}` : null, () => getShabad(content, source ?? 'sggs', params.id));
  const lines = shabad.data ?? [];
  const first = lines[0];
  const focusLine = lines.find((l) => l.id === highlightId) ?? first;

  useEffect(() => {
    if (!source || !focusLine) return;
    const entry = { source, shabadId: params.id, lineId: focusLine.id, gurmukhi: focusLine.gurmukhi };
    recordShabadView(user, entry).catch(() => undefined);
    isFavorite(user, source, params.id).then(setIsSaved, () => undefined);
  }, [user, source, params.id, focusLine]);

  if (!source) return <Message isError title="Unknown granth" />;
  if (shabad.error) return <Message isError title="Could not load shabad" detail={shabad.error} />;
  if (!first || !focusLine) return shabad.isLoading ? <Loading /> : <Message title="Shabad not found" />;

  const toggleSaved = async () => {
    if (isSaved) await removeFavorite(user, source, params.id);
    else await addFavorite(user, { source, shabadId: params.id, lineId: focusLine.id, gurmukhi: focusLine.gurmukhi });
    setIsSaved(!isSaved);
  };

  const share = () => {
    const options = { hindiScript: settings.hindiScript, larivaar: false };
    const text = lines.map((l) => plainLine(l.gurmukhi, options)).join('\n');
    Share.share({ message: `${text}\n\n— ${headerLine(first)}` }).catch(() => undefined);
  };

  const goToShabad = (shabadId: string | null) => {
    if (shabadId) router.replace({ pathname: '/shabad/[source]/[id]', params: { source, id: shabadId } });
  };

  const highlightIndex = lines.findIndex((l) => l.id === highlightId);

  return (
    <Screen>
      {settings.keepScreenOn ? <KeepAwake /> : null}
      <Stack.Screen
        options={{
          title: SOURCE_NAMES[source].short,
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Share shabad" onPress={share} hitSlop={8}>
                <Txt color={theme.accent}>Share</Txt>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? 'Remove from saved' : 'Save shabad'} onPress={toggleSaved} hitSlop={8}>
                <Txt color={theme.accent}>{isSaved ? '♥' : '♡'}</Txt>
              </Pressable>
            </View>
          ),
        }}
      />
      <FlatList
        ref={listRef}
        data={lines}
        keyExtractor={(l) => String(l.id)}
        initialScrollIndex={highlightIndex > 0 ? highlightIndex : undefined}
        onScrollToIndexFailed={({ index }) => setTimeout(() => listRef.current?.scrollToIndex({ index, animated: false }), 100)}
        ListHeaderComponent={
          <View style={[styles.meta, { borderBottomColor: theme.border }]}>
            <Txt kind="label" color={theme.accent}>
              {headerLine(first)}
            </Txt>
            {first.bani ? <Txt kind="caption">{first.bani}</Txt> : null}
          </View>
        }
        renderItem={({ item }) => <ShabadLineView line={item} isHighlighted={item.id === highlightId} />}
        ListFooterComponent={
          <View style={styles.footer}>
            <Button kind="quiet" label="‹ Previous" onPress={() => goToShabad(first.prev_shabad_id)} />
            <Button
              kind="quiet"
              label={`${SOURCE_NAMES[source].pageWord} ${first.ang}`}
              onPress={() => router.push({ pathname: '/ang/[source]/[ang]', params: { source, ang: String(first.ang) } })}
            />
            <Button kind="quiet" label="Next ›" onPress={() => goToShabad(first.next_shabad_id)} />
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', gap: Spacing.four, alignItems: 'center' },
  meta: { padding: Spacing.three, gap: 2, borderBottomWidth: StyleSheet.hairlineWidth },
  footer: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three, gap: Spacing.two },
});
