/** Search Gurbani: first letters, words or ang, typed on the built-in Gurmukhi/Hindi keyboard or the phone's. */
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GurbaniKeyboard } from '@/components/gurbani-keyboard';
import { cleanTranslation, GurbaniText } from '@/components/gurbani-text';
import { MATCH_POSITIONS, ReadingSettings, SEARCH_MODES, SearchSettings } from '@/components/reading-settings';
import { SettingsSheet } from '@/components/reading-settings-sheet';
import { ActionIcon, TileIcon } from '@/components/tile-icon';
import { Backdrop, Button, Chip, Loading, Message, Segmented, Txt } from '@/components/ui';
import { glass, selectedGlass, softShadow } from '@/constants/glass';
import { KEYBOARD_FONTS } from '@/constants/fonts';
import { GurbaniFonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useAsync, useDebounced } from '@/hooks/use-async';
import { useLoadedFont } from '@/hooks/use-font';
import { useScript } from '@/hooks/use-script';
import { useTheme } from '@/hooks/use-theme';
import { resultDetails, type SearchResult } from '@/lib/db/content';
import { ALL_SOURCES, type SourceId } from '@/lib/db/types';
import { listFavorites, listShabadHistory, purgeHistory, recordSearch } from '@/lib/db/user';
import { confirmAction, notify } from '@/lib/dialogs';
import { plainLine } from '@/lib/gurmukhi/display';
import { toDevanagari } from '@/lib/gurmukhi/to-devanagari';
import { matchedWordIndexes } from '@/lib/search/highlight';
import { toGurmukhi, type SearchMode } from '@/lib/search/query';
import { onePerShabad, prefetchSearchIndex, RESULTS_NEED_DETAILS, search } from '@/lib/search/search';
import { type KeyboardLanguage, type Settings } from '@/lib/settings';
import { SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

/** Placeholders in the ASCII scheme: the keyboard font draws them as Gurmukhi or Hindi. */
const FONT_PLACEHOLDERS: Record<SearchMode, string> = { 'first-letters': 'rjqq', words: 'rsnw jpqI', ang: '24' };
const PLAIN_PLACEHOLDERS: Record<SearchMode, string> = {
  'first-letters': 'First letters, e.g. ਰਜਤਤ or rjqq',
  words: 'Words, e.g. ਰਸਨਾ',
  ang: 'Ang number, e.g. 24',
};
/** The script name on the toggle back to the built-in keyboard. */
const SCRIPT_TOGGLE: Record<KeyboardLanguage, string> = { gurmukhi: 'ੳਅੲ', hindi: 'अआइ' };

const DEBOUNCE_MS = 150;
/** Translations fetched for the first results (the website reads them over the network). */
const DETAILS_BATCH = 25;
const HISTORY_SHOWN = 100;
const TARGET = 44;
const UNICODE_SCRIPT = /[ऀ-ॿ਀-੿]/;
const DEFAULT_SOURCES: readonly SourceId[] = ['sggs'];

/** Errors from the query builder are already plain words; anything else is a loading problem. */
const PLAIN_ERRORS = new Set(['Type the first letter of each word', 'Type a word to search', 'Enter an ang number, e.g. 24', 'Choose at least one granth to search']);

/** "SGGS · starts with": what is being searched, shown under the results and with "No matches". */
function scopeText(settings: Settings): string {
  const granths =
    settings.sources.length === ALL_SOURCES.length
      ? 'All granths'
      : settings.sources.length === 1
        ? SOURCE_NAMES[settings.sources[0]].short
        : settings.sources.map((s) => SOURCE_NAMES[s].short).join(', ');
  if (settings.searchMode === 'ang') return granths;
  const position = MATCH_POSITIONS.find((p) => p.value === settings.matchPosition)?.label.toLowerCase() ?? '';
  const fuzzy = settings.searchMode === 'words' && settings.fuzzy ? ' · fuzzy' : '';
  return `${granths} · ${position}${fuzzy}`;
}

function countText(count: number, settings: Settings): string {
  const found = count === settings.maxHits ? `First ${count} results` : `${count} ${count === 1 ? 'result' : 'results'}`;
  return `${found} · ${scopeText(settings)}`;
}

/** The example of first-letter search, in the keyboard's script. */
function FirstLettersHint({ language }: { language: KeyboardLanguage }) {
  const theme = useTheme();
  const isHindi = language === 'hindi';
  const script = (gurmukhi: string) => (isHindi ? toDevanagari(gurmukhi) : gurmukhi);
  const scriptStyle = { fontFamily: isHindi ? GurbaniFonts.devanagari : GurbaniFonts.gurmukhi, color: isHindi ? theme.hindi : theme.gurbani };
  return (
    <View style={[styles.hint, glass(theme)]}>
      <Txt kind="label" color={theme.text}>
        How to search
      </Txt>
      <Txt kind="caption">Type the first letter of each word of a line you remember.</Txt>
      <Text style={[styles.hintExample, { color: theme.textSecondary }]}>
        <Text style={scriptStyle}>{script('ਰਜਤਤ')}</Text>
        {'  finds  '}
        <Text style={scriptStyle}>{script('ਰਸਨਾ ਜਪਤੀ ਤੂਹੀ ਤੂਹੀ')}</Text>
      </Text>
      <Txt kind="caption">Words searches whole words; Ang opens a page. ABC switches to your phone&apos;s keyboard.</Txt>
    </View>
  );
}

/** Shabads opened before, newest first; tap one to open it again. */
function SearchHistory({ onScrollStart }: { onScrollStart: () => void }) {
  const theme = useTheme();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const { user, settings } = useAppData();
  const history = useAsync('shabad-history', () => listShabadHistory(user));
  const { reload } = history;
  useFocusEffect(useCallback(() => reload(), [reload]));

  const purge = async () => {
    const isSure = await confirmAction('Purge history?', 'Your recent searches and opened shabads will be removed. Favorites stay.', 'Purge');
    if (!isSure) return;
    purgeHistory(user).then(reload, (e: unknown) => notify('Could not purge history', String(e)));
  };

  const items = (history.data ?? []).slice(0, HISTORY_SHOWN);
  // one line per shabad, in the app language
  const isHindi = useScript().script === 'hindi';
  return (
    <ScrollView keyboardShouldPersistTaps="handled" onScrollBeginDrag={onScrollStart} contentContainerStyle={[styles.history, { paddingBottom: Spacing.five + tabBarSpace }]}>
      {items.length === 0 ? <FirstLettersHint language={settings.keyboardLanguage} /> : null}
      <Txt kind="label">Recently opened</Txt>
      {items.length === 0 ? <Txt kind="caption">Shabads you open appear here.</Txt> : null}
      {items.length > 0 ? (
        <View style={[styles.historyList, glass(theme)]}>
          {items.map((item, index) => (
            <Pressable
              key={`${item.source}:${item.shabad_id}`}
              accessibilityRole="button"
              accessibilityLabel={`Open ${plainLine(item.gurmukhi, { hindiScript: isHindi, larivaar: false })}, ${SOURCE_NAMES[item.source].short}`}
              onPress={() => router.push({ pathname: '/shabad/[source]/[id]', params: { source: item.source, id: item.shabad_id, line: String(item.line_id) } })}
              style={({ pressed }) => [
                styles.historyRow,
                index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                pressed && { backgroundColor: theme.accentSoft },
              ]}>
              <Text
                numberOfLines={1}
                style={[styles.historyLine, isHindi ? { fontFamily: GurbaniFonts.devanagari, color: theme.hindi } : { color: theme.gurbani }]}>
                {plainLine(item.gurmukhi, { hindiScript: isHindi, larivaar: settings.larivaar })}
              </Text>
              <Txt kind="caption">{SOURCE_NAMES[item.source].short}</Txt>
            </Pressable>
          ))}
        </View>
      ) : null}
      {items.length > 0 ? (
        <View style={styles.purge}>
          <Button kind="quiet" isSmall label="Purge history" onPress={purge} />
        </View>
      ) : null}
    </ScrollView>
  );
}

/** "No matches", with one-tap ways to widen the search that make sense for the current mode. */
function NoMatches({ settings, onChange }: { settings: Settings; onChange: (patch: Partial<Settings>) => void }) {
  const canWidenGranths = settings.sources.length < ALL_SOURCES.length;
  const canMatchAnywhere = settings.searchMode !== 'ang' && settings.matchPosition !== 'anywhere';
  const canFuzzy = settings.searchMode === 'words' && !settings.fuzzy;
  const detail = settings.searchMode === 'ang' ? `No ang by that number in ${scopeText(settings)}.` : `Nothing found in ${scopeText(settings)}.`;
  return (
    <Message title="No matches" detail={detail}>
      {canWidenGranths ? <Button label="Search all granths" onPress={() => onChange({ sources: [...ALL_SOURCES] })} /> : null}
      {canMatchAnywhere ? <Button kind="quiet" label="Match anywhere" onPress={() => onChange({ matchPosition: 'anywhere' })} /> : null}
      {canFuzzy ? <Button kind="quiet" label="Fuzzy" onPress={() => onChange({ fuzzy: true })} /> : null}
    </Message>
  );
}

/** Match position, fuzzy and granths, with labelled rows; opened from the filter button. */
function FilterPanel({ onMoreSettings }: { onMoreSettings: () => void }) {
  const theme = useTheme();
  const router = useRouter();
  const { settings, updateSettings } = useAppData();
  const [isLastGranthNote, setLastGranthNote] = useState(false);

  const toggleSource = (source: SourceId) => {
    const has = settings.sources.includes(source);
    const next = has ? settings.sources.filter((s) => s !== source) : ALL_SOURCES.filter((s) => s === source || settings.sources.includes(s));
    setLastGranthNote(next.length === 0);
    if (next.length > 0) updateSettings({ sources: next });
  };

  return (
    <View style={[styles.filterPanel, glass(theme)]}>
      {settings.searchMode !== 'ang' ? (
        <View style={styles.filterGroup}>
          <Txt kind="label">Match</Txt>
          <View role="radiogroup" style={styles.chips}>
            {MATCH_POSITIONS.map((p) => (
              <Chip key={p.value} role="radio" label={p.label} isSelected={settings.matchPosition === p.value} onPress={() => updateSettings({ matchPosition: p.value })} />
            ))}
            {settings.searchMode === 'words' ? (
              <Chip role="checkbox" label="Fuzzy" isSelected={settings.fuzzy} onPress={() => updateSettings({ fuzzy: !settings.fuzzy })} />
            ) : null}
          </View>
        </View>
      ) : null}
      <View style={styles.filterGroup}>
        <Txt kind="label">Granths</Txt>
        <View style={styles.chips}>
          {ALL_SOURCES.map((source) => (
            <Chip key={source} role="checkbox" label={SOURCE_NAMES[source].short} isSelected={settings.sources.includes(source)} onPress={() => toggleSource(source)} />
          ))}
        </View>
        {isLastGranthNote ? (
          <Txt kind="caption" style={styles.note}>
            At least one granth stays selected.
          </Txt>
        ) : null}
      </View>
      <View style={styles.filterLinks}>
        <Button kind="quiet" isSmall label="Browse by raag or bani" onPress={() => router.push({ pathname: '/browse/[source]', params: { source: settings.sources[0] ?? 'sggs' } })} />
        <Button kind="quiet" isSmall label="More settings" icon={<TileIcon name="settings" size={18} />} onPress={onMoreSettings} />
      </View>
    </View>
  );
}

export default function SearchScreen() {
  const theme = useTheme();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const { text: inScript } = useScript();
  const { content, user, settings, updateSettings } = useAppData();
  const params = useLocalSearchParams<{ q?: string }>();
  const [text, setText] = useState(params.q ?? '');
  const [isKeyboardOpen, setKeyboardOpen] = useState(true);
  const [isSettingsOpen, setSettingsOpen] = useState(false);
  const [areFiltersOpen, setFiltersOpen] = useState(false);
  // A search picked from History arrives as ?q=; adopt it when it changes (state adjusted during render).
  const [seenQ, setSeenQ] = useState(params.q);
  if (params.q !== seenQ) {
    setSeenQ(params.q);
    if (params.q) setText(params.q);
  }
  const query = useDebounced(text.trim(), DEBOUNCE_MS);
  const keyboardFont = useLoadedFont(KEYBOARD_FONTS[settings.keyboardLanguage]);
  const isBuiltin = settings.builtinKeyboard;
  const usesKeyboardFont = isBuiltin && keyboardFont !== null && !UNICODE_SCRIPT.test(text);
  const isBuiltinOpen = isBuiltin && isKeyboardOpen;

  const key = query ? JSON.stringify([query, settings.searchMode, settings.matchPosition, settings.fuzzy, settings.sources, settings.onePerShabad, settings.maxHits]) : null;
  const results = useAsync(
    key,
    async () => {
      const rows = await search(content, {
        mode: settings.searchMode,
        text: query,
        sources: settings.sources,
        position: settings.matchPosition,
        fuzzy: settings.fuzzy,
        limit: settings.maxHits,
        canScanText: Platform.OS !== 'web',
      });
      return settings.onePerShabad ? onePerShabad(rows) : rows;
    },
    { keepPrevious: true },
  );

  // the website downloads its search index once; start now so the first search is quick
  const sourcesKey = settings.sources.join(',');
  useEffect(() => prefetchSearchIndex(sourcesKey.split(',') as SourceId[]), [sourcesKey]);

  // the website's results arrive without translations; fetch them for the lines on screen first
  const detailIds = RESULTS_NEED_DETAILS ? (results.data ?? []).slice(0, DETAILS_BATCH).map((r) => r.id) : [];
  const details = useAsync(detailIds.length ? `details:${detailIds.join(',')}` : null, async () => {
    const rows = await resultDetails(content, detailIds);
    return new Map(rows.map((r) => [r.id, r]));
  });
  // shabads already in Favorites get a filled heart; re-read when returning to Search
  const favorites = useAsync('search-favorites', async () => new Set((await listFavorites(user)).map((f) => `${f.source}:${f.shabad_id}`)));
  const { reload: reloadFavorites } = favorites;
  useFocusEffect(useCallback(() => reloadFavorites(), [reloadFavorites]));
  const isFavorite = (item: SearchResult) => favorites.data?.has(`${item.source}:${item.shabad_id}`) ?? false;

  const englishOf = (item: SearchResult): string | null => {
    const en = item.en ?? details.data?.get(item.id)?.en ?? null;
    return en ? cleanTranslation(en) : null;
  };

  const isScopeChanged =
    settings.sources.length !== DEFAULT_SOURCES.length || settings.sources[0] !== DEFAULT_SOURCES[0] || settings.matchPosition !== 'start' || settings.fuzzy;
  const highlight = { mode: settings.searchMode, text: query, position: settings.matchPosition, fuzzy: settings.fuzzy };
  const scriptOf = (line: string) => plainLine(line, { hindiScript: settings.shabadLanguage === 'hindi', larivaar: false });

  const remember = () => recordSearch(user, settings.searchMode, query).catch(() => undefined);

  const openResult = (result: SearchResult) => {
    remember();
    if (settings.searchMode === 'ang') {
      router.push({ pathname: '/ang/[source]/[ang]', params: { source: result.source, ang: String(result.ang) } });
      return;
    }
    router.push({ pathname: '/shabad/[source]/[id]', params: { source: result.source, id: result.shabad_id, line: String(result.id) } });
  };

  const submit = () => {
    setKeyboardOpen(false);
    remember();
  };

  // an updater, so two keys typed in the same instant (two thumbs) both land
  const type = (next: string | ((current: string) => string)) => {
    setText(next);
    setFiltersOpen(false);
  };

  const renderBody = () => {
    if (!query) return <SearchHistory onScrollStart={() => setKeyboardOpen(false)} />;
    if (results.error) {
      const isPlain = PLAIN_ERRORS.has(results.error);
      return (
        <Message title={isPlain ? results.error : "Search didn't work"} detail={isPlain ? undefined : 'The search index could not be read. Check your connection and try again.'}>
          {isPlain ? null : <Button label="Try again" onPress={results.reload} />}
        </Message>
      );
    }
    if (results.isLoading && !results.data) return <Loading />;
    if (results.data && results.data.length === 0) return <NoMatches settings={settings} onChange={updateSettings} />;
    const isRefreshing = results.isLoading;
    return (
      <FlatList
        data={results.data}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={() => setKeyboardOpen(false)}
        style={isRefreshing && styles.refreshing}
        contentContainerStyle={[styles.resultsContent, { paddingBottom: Spacing.five + tabBarSpace }]}
        ListHeaderComponent={
          <View aria-live="polite" style={styles.count}>
            <Txt kind="caption">{isRefreshing ? `Searching… · ${scopeText(settings)}` : countText(results.data?.length ?? 0, settings)}</Txt>
          </View>
        }
        renderItem={({ item }) => {
          const where = `${SOURCE_NAMES[item.source].short} · ${SOURCE_NAMES[item.source].pageWord} ${item.ang}`;
          const english = englishOf(item);
          const isSaved = isFavorite(item);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${scriptOf(item.gurmukhi)}. ${english ? `${english.replace(/[.\s]+$/, '')}. ` : ''}${where}${isSaved ? '. In Favorites' : ''}`}
              onPress={() => openResult(item)}
              style={({ pressed }) => [styles.result, glass(theme), { opacity: pressed ? 0.75 : 1 }]}>
              <GurbaniText line={item.gurmukhi} matchedWords={matchedWordIndexes(item.gurmukhi, highlight)} />
              {english ? (
                <Txt kind="caption" numberOfLines={2} color={theme.translationEnglish}>
                  {english}
                </Txt>
              ) : null}
              <View style={styles.resultMeta}>
                <Txt kind="caption">{where}</Txt>
                {isSaved ? (
                  // the same saved-heart badge as on the shabad page: kesri wash, kesri rim
                  <View style={[styles.savedBadge, glass(theme), { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}>
                    <ActionIcon name="heart" isFilled size={18} />
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        }}
      />
    );
  };

  const typedUnicode = text ? toGurmukhi(text) : '';
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      <Backdrop />
      <View style={styles.inner}>
        <View style={styles.header}>
          <View style={styles.searchRow}>
            {/* The frosted glass sits on this box, not on the text field: iPhone Safari draws the text of a
                blurred-glass field soft and smeared, so the field itself stays plain and sharp. */}
            <View
              style={[
                styles.inputGlass,
                glass(theme, true, true),
                softShadow,
                { borderColor: isKeyboardOpen ? theme.accent : theme.glassBorder },
              ]}>
            <TextInput
              value={text}
              onChangeText={type}
              onFocus={() => setKeyboardOpen(true)}
              onSubmitEditing={submit}
              placeholder={usesKeyboardFont || (isBuiltin && !text) ? FONT_PLACEHOLDERS[settings.searchMode] : inScript(PLAIN_PLACEHOLDERS[settings.searchMode])}
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              showSoftInputOnFocus={!isBuiltin}
              inputMode={isBuiltin ? 'none' : settings.searchMode === 'ang' ? 'numeric' : 'text'}
              // the field shows ASCII drawn in a Gurbani font; screen readers get the real letters
              accessibilityLabel={typedUnicode ? `Search Gurbani: ${settings.keyboardLanguage === 'hindi' ? toDevanagari(typedUnicode) : typedUnicode}` : 'Search Gurbani'}
              style={[
                styles.input,
                {
                  color: theme.text,
                  fontFamily: isBuiltin && keyboardFont && (usesKeyboardFont || !text) ? keyboardFont : GurbaniFonts.gurmukhi,
                  fontSize: usesKeyboardFont || (isBuiltin && !text) ? 26 : 20,
                },
              ]}
            />
            </View>
            {text ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => type('')} style={styles.clear}>
                <ActionIcon name="close" size={18} color={theme.textSecondary} />
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isBuiltin ? "Use the phone's keyboard" : 'Use the built-in Gurbani keyboard'}
              onPress={() => {
                updateSettings({ builtinKeyboard: !isBuiltin });
                setKeyboardOpen(true);
              }}
              style={({ pressed }) => [styles.kbToggle, glass(theme), pressed && styles.pressed]}>
              <ActionIcon name="keyboard" size={18} />
              <Text
                style={[
                  styles.kbToggleText,
                  { color: theme.text, fontFamily: isBuiltin ? undefined : settings.keyboardLanguage === 'hindi' ? GurbaniFonts.devanagari : GurbaniFonts.gurmukhi },
                ]}>
                {isBuiltin ? 'ABC' : SCRIPT_TOGGLE[settings.keyboardLanguage]}
              </Text>
            </Pressable>
          </View>
          <View style={styles.modeRow}>
            <View style={styles.modeSegments}>
              <Segmented options={SEARCH_MODES} value={settings.searchMode} onChange={(searchMode) => updateSettings({ searchMode })} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Search filters: ${scopeText(settings)}`}
              aria-expanded={areFiltersOpen}
              onPress={() => setFiltersOpen(!areFiltersOpen)}
              style={({ pressed }) => [styles.filterButton, areFiltersOpen ? selectedGlass(theme) : glass(theme), pressed && styles.pressed]}>
              <TileIcon name="settings" size={24} />
              {isScopeChanged ? <View style={[styles.filterDot, { backgroundColor: theme.accent, borderColor: theme.background }]} /> : null}
            </Pressable>
          </View>
          {areFiltersOpen ? (
            <FilterPanel
              onMoreSettings={() => {
                setKeyboardOpen(false);
                setSettingsOpen(true);
              }}
            />
          ) : null}
        </View>
        <View style={styles.body}>{renderBody()}</View>
        <SettingsSheet title="Search settings" isOpen={isSettingsOpen} onClose={() => setSettingsOpen(false)}>
          <SearchSettings isCompact />
          <ReadingSettings />
        </SettingsSheet>
        {isBuiltinOpen ? (
          // on the website the tab bar floats at the bottom: the keyboard sits just above it, with a gap
          <View style={tabBarSpace > 0 && { paddingBottom: tabBarSpace + Spacing.two }}>
            <GurbaniKeyboard
              key={settings.searchMode === 'ang' ? 'numeric' : 'letters'}
              language={settings.keyboardLanguage}
              isNumeric={settings.searchMode === 'ang'}
              onKey={(k) => type((t) => t + k)}
              onBackspace={() => setText((t) => [...t].slice(0, -1).join(''))}
              onSubmit={submit}
              onToggleLanguage={() => updateSettings({ keyboardLanguage: settings.keyboardLanguage === 'hindi' ? 'gurmukhi' : 'hindi' })}
              onHide={() => setKeyboardOpen(false)}
            />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  inner: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, gap: Spacing.two },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  inputGlass: { flex: 1, minWidth: 0, borderRadius: Radius.pill, overflow: 'hidden' },
  input: { width: '100%', backgroundColor: 'transparent', borderWidth: 0, paddingHorizontal: Spacing.four, paddingVertical: 8, paddingRight: TARGET + Spacing.one, minHeight: 50 },
  // a full 44px target inside the field's right end, clear of the keyboard toggle beside it
  clear: { position: 'absolute', right: 64 + Spacing.two + 4, width: TARGET, height: TARGET, alignItems: 'center', justifyContent: 'center' },
  kbToggle: { borderRadius: Radius.pill, minWidth: 64, height: 52, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', gap: 1 },
  kbToggleText: { fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  modeSegments: { flex: 1, minWidth: 0 },
  filterButton: { width: TARGET + 8, height: TARGET + 8, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  filterDot: { position: 'absolute', top: 8, right: 8, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  filterPanel: { gap: Spacing.three, padding: Spacing.three, borderRadius: Radius.large - 4 },
  filterGroup: { gap: Spacing.two },
  filterLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  note: { marginTop: -2 },
  body: { flex: 1 },
  refreshing: { opacity: 0.45 },
  resultsContent: { paddingBottom: Spacing.five },
  count: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  savedBadge: { width: 32, height: 32, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  resultMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  result: { marginHorizontal: Spacing.three, marginBottom: Spacing.two, padding: Spacing.three, gap: 4, borderRadius: Radius.large - 4 },
  history: { padding: Spacing.three, paddingBottom: Spacing.five, gap: Spacing.two },
  historyList: { borderRadius: Radius.large - 4, overflow: 'hidden' },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, minHeight: 46 },
  historyLine: { flex: 1, fontFamily: GurbaniFonts.gurmukhi, fontSize: 18, lineHeight: 26 },
  purge: { alignItems: 'center', marginTop: Spacing.two },
  hint: { gap: Spacing.one, padding: Spacing.three, borderRadius: Radius.large - 4, marginBottom: Spacing.two },
  hintExample: { fontSize: 16, lineHeight: 26 },
});
