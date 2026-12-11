import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GurbaniText } from '@/components/gurbani-text';
import { Chip, Loading, Message, Segmented, Txt } from '@/components/ui';
import { GurbaniFonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAsync, useDebounced } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import type { SearchResult } from '@/lib/db/content';
import { ALL_SOURCES, type SourceId } from '@/lib/db/types';
import { recordSearch } from '@/lib/db/user';
import type { MatchPosition, SearchMode } from '@/lib/search/query';
import { onePerShabad, search } from '@/lib/search/search';
import { SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

const MODES = [
  { value: 'first-letters', label: 'First letters' },
  { value: 'words', label: 'Words' },
  { value: 'ang', label: 'Ang' },
] as const satisfies readonly { value: SearchMode; label: string }[];

const POSITIONS = [
  { value: 'start', label: 'Starts with' },
  { value: 'anywhere', label: 'Anywhere' },
  { value: 'exact', label: 'Exact' },
] as const satisfies readonly { value: MatchPosition; label: string }[];

const PLACEHOLDERS: Record<SearchMode, string> = {
  'first-letters': 'e.g. ਰਜਤਤ or rjqq',
  words: 'e.g. ਰਸਨਾ or rsnw',
  ang: 'Ang number, e.g. 24',
};

const RESULT_LIMIT = 300;
const DEBOUNCE_MS = 250;

export default function SearchScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { content, user, settings, updateSettings } = useAppData();
  const params = useLocalSearchParams<{ q?: string }>();
  const [text, setText] = useState(params.q ?? '');
  // A search picked from History arrives as ?q=; adopt it when it changes (state adjusted during render).
  const [seenQ, setSeenQ] = useState(params.q);
  if (params.q !== seenQ) {
    setSeenQ(params.q);
    if (params.q) setText(params.q);
  }
  const query = useDebounced(text.trim(), DEBOUNCE_MS);

  const key = query ? JSON.stringify([query, settings.searchMode, settings.matchPosition, settings.fuzzy, settings.sources, settings.onePerShabad]) : null;
  const results = useAsync(
    key,
    async () => {
    const rows = await search(content, {
      mode: settings.searchMode,
      text: query,
      sources: settings.sources,
      position: settings.matchPosition,
      fuzzy: settings.fuzzy,
      limit: RESULT_LIMIT,
      canScanText: Platform.OS !== 'web',
    });
    return settings.onePerShabad ? onePerShabad(rows) : rows;
    },
    { keepPrevious: true },
  );

  const toggleSource = (source: SourceId) => {
    const has = settings.sources.includes(source);
    const next = has ? settings.sources.filter((s) => s !== source) : [...settings.sources, source];
    if (next.length > 0) updateSettings({ sources: next });
  };

  const openResult = (result: SearchResult) => {
    recordSearch(user, settings.searchMode, query).catch(() => undefined);
    if (settings.searchMode === 'ang') {
      router.push({ pathname: '/ang/[source]/[ang]', params: { source: result.source, ang: String(result.ang) } });
      return;
    }
    router.push({ pathname: '/shabad/[source]/[id]', params: { source: result.source, id: result.shabad_id, line: String(result.id) } });
  };

  const renderBody = () => {
    if (!query) {
      return <Message title="ਖੋਜ" detail="Type the first letter of each word of a line, in Gurmukhi or in the ASCII font scheme." />;
    }
    if (results.error) return <Message title="Can't search that" detail={results.error} />;
    if (results.isLoading && !results.data) return <Loading />;
    if (results.data && results.data.length === 0) return <Message title="No matches" detail="Try 'Anywhere', fuzzy matching, or more granths." />;
    return (
      <FlatList
        data={results.data}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <Txt kind="caption" style={styles.count}>
            {results.data?.length === RESULT_LIMIT ? `First ${RESULT_LIMIT} results` : `${results.data?.length ?? 0} results`}
          </Txt>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => openResult(item)}
            style={({ pressed }) => [styles.result, { borderBottomColor: theme.border, backgroundColor: pressed ? theme.backgroundSelected : 'transparent' }]}>
            <GurbaniText line={item.gurmukhi} />
            {item.en ? (
              <Txt kind="caption" numberOfLines={2}>
                {item.en}
              </Txt>
            ) : null}
            <Txt kind="label" color={theme.accent}>
              {SOURCE_NAMES[item.source].short} · {SOURCE_NAMES[item.source].pageWord} {item.ang}
            </Txt>
          </Pressable>
        )}
      />
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.inner}>
        <View style={styles.header}>
          <Txt kind="title" style={styles.brand}>
            Gurbani <Txt kind="title" color={theme.accent}>Khoj</Txt>
          </Txt>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={PLACEHOLDERS[settings.searchMode]}
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType={settings.searchMode === 'ang' ? 'number-pad' : 'default'}
            accessibilityLabel="Search Gurbani"
            clearButtonMode="while-editing"
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: theme.border, fontFamily: GurbaniFonts.gurmukhi }]}
          />
          <Segmented options={MODES} value={settings.searchMode} onChange={(searchMode) => updateSettings({ searchMode })} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {settings.searchMode !== 'ang'
              ? POSITIONS.map((p) => (
                  <Chip key={p.value} label={p.label} isSelected={settings.matchPosition === p.value} onPress={() => updateSettings({ matchPosition: p.value })} />
                ))
              : null}
            {settings.searchMode === 'words' ? (
              <Chip label="Fuzzy" isSelected={settings.fuzzy} onPress={() => updateSettings({ fuzzy: !settings.fuzzy })} />
            ) : null}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {ALL_SOURCES.map((source) => (
              <Chip key={source} label={SOURCE_NAMES[source].short} isSelected={settings.sources.includes(source)} onPress={() => toggleSource(source)} />
            ))}
          </ScrollView>
        </View>
        {renderBody()}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  inner: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, gap: Spacing.two },
  brand: { fontSize: 30, lineHeight: 36, letterSpacing: -0.5 },
  input: { borderWidth: 1, borderRadius: Radius.medium, paddingHorizontal: Spacing.three, paddingVertical: 12, fontSize: 20 },
  chips: { gap: Spacing.two, paddingVertical: 2 },
  count: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  result: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
});
