/**
 * The reading options (theme, script, fonts, sizes, colours, translations, view). Shown on the
 * Settings screen and in the floating panel of every reading screen; changes apply at once.
 */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Chip, SectionTitle, Segmented, ToggleRow, Txt } from '@/components/ui';
import { GURMUKHI_FONTS, HINDI_FONTS } from '@/constants/fonts';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ALL_SOURCES, type SourceId } from '@/lib/db/types';
import type { MatchPosition, SearchMode } from '@/lib/search/query';
import {
  FONT_MAX,
  FONT_MIN,
  MAX_HITS_CHOICES,
  type KeyboardLanguage,
  TEXT_COLOURS,
  THEME_COLOUR,
  TRANSLATION_LABELS,
  type ReadingView,
  type Settings,
  type ShabadLanguage,
  type ThemePreference,
  type TranslationKey,
} from '@/lib/settings';
import { SOURCE_NAMES } from '@/lib/sources';
import { useSettings } from '@/providers/app-data';

const THEMES = [
  { value: 'frosted', label: 'Frosted' },
  { value: 'frosted-dark', label: 'Frosted Dark' },
  { value: 'classic', label: 'Classic' },
  { value: 'dark', label: 'Dark' },
  { value: 'dark-cursive', label: 'Dark Cursive' },
  { value: 'system', label: 'System' },
] as const satisfies readonly { value: ThemePreference; label: string }[];

const LANGUAGES = [
  { value: 'gurmukhi', label: 'Gurmukhi' },
  { value: 'hindi', label: 'Hindi' },
  { value: 'both', label: 'Both' },
] as const satisfies readonly { value: ShabadLanguage; label: string }[];

const VIEWS = [
  { value: 'autoscroll', label: 'AutoScroll View' },
  { value: 'granth', label: 'Granth View' },
] as const satisfies readonly { value: ReadingView; label: string }[];

const SEARCH_MODES = [
  { value: 'first-letters', label: 'First letters' },
  { value: 'words', label: 'Words' },
  { value: 'ang', label: 'Ang' },
] as const satisfies readonly { value: SearchMode; label: string }[];

const QUERY_FORMATS = [
  { value: 'start', label: 'Starts with (abc*)' },
  { value: 'anywhere', label: 'Anywhere (*abc*)' },
  { value: 'exact', label: 'Exact' },
] as const satisfies readonly { value: MatchPosition; label: string }[];

const KEYBOARD_LANGUAGES = [
  { value: 'gurmukhi', label: 'Gurmukhi' },
  { value: 'hindi', label: 'Hindi' },
] as const satisfies readonly { value: KeyboardLanguage; label: string }[];

const SIZE_STEP = 2;
const MIN_SPEED = 1;
const MAX_SPEED = 10;
const SWATCH = 30;

export function Stepper({
  label,
  value,
  onChange,
  step = SIZE_STEP,
  min = FONT_MIN,
  max = FONT_MAX,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  const set = (v: number) => onChange(Math.max(min, Math.min(max, v)));
  return (
    <View style={styles.stepper}>
      <Txt style={styles.grow}>{`${label}: ${value}`}</Txt>
      <Button kind="quiet" label="−" onPress={() => set(value - step)} />
      <Button kind="quiet" label="+" onPress={() => set(value + step)} />
    </View>
  );
}

export function ChipRow<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {options.map((o) => (
        <Chip key={String(o.value)} label={o.label} isSelected={o.value === value} onPress={() => onChange(o.value)} />
      ))}
    </ScrollView>
  );
}

export function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.labelled}>
      <Txt kind="caption" style={styles.caption}>
        {label}
      </Txt>
      {children}
    </View>
  );
}

/** A row of colour swatches; the first follows the theme. */
function ColourRow({ label, value, themeColour, onChange }: { label: string; value: string; themeColour: string; onChange: (value: string) => void }) {
  const theme = useTheme();
  const options = [{ value: THEME_COLOUR, label: 'Theme colour', swatch: themeColour }, ...TEXT_COLOURS.map((c) => ({ ...c, swatch: c.value }))];
  return (
    <Labelled label={label}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {options.map((o) => {
          const isSelected = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${o.label}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => onChange(o.value)}
              style={[styles.swatchRing, { borderColor: isSelected ? theme.accent : 'transparent' }]}>
              <View style={[styles.swatch, { backgroundColor: o.swatch, borderColor: theme.border }]}>
                {o.value === THEME_COLOUR ? (
                  <Txt kind="caption" color={theme.background} style={styles.swatchMark}>
                    T
                  </Txt>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </Labelled>
  );
}

/** Dark Cursive is the Dark theme with the Raajaa font, as in the original app. */
export function themeChange(theme: ThemePreference): Partial<Settings> {
  if (theme === 'dark-cursive') return { theme, gurmukhiFont: 'raajaa' };
  return { theme, gurmukhiFont: 'amarlipi' };
}

/** Everything about how Gurbani is shown. */
export function ReadingSettings() {
  const theme = useTheme();
  const [settings, update] = useSettings();
  const showsGurmukhi = settings.shabadLanguage !== 'hindi';
  const showsHindi = settings.shabadLanguage !== 'gurmukhi';

  const toggleTranslation = (key: TranslationKey, isOn: boolean) => {
    const order = Object.keys(TRANSLATION_LABELS) as TranslationKey[];
    const next = isOn ? [...settings.translations, key] : settings.translations.filter((k) => k !== key);
    update({ translations: order.filter((k) => next.includes(k)) });
  };

  return (
    <>
      <SectionTitle>Theme</SectionTitle>
      <ChipRow options={THEMES} value={settings.theme} onChange={(t) => update(themeChange(t))} />

      <SectionTitle>Shabad language</SectionTitle>
      <View style={styles.padded}>
        <Segmented options={LANGUAGES} value={settings.shabadLanguage} onChange={(shabadLanguage) => update({ shabadLanguage })} />
      </View>

      {showsGurmukhi ? (
        <>
          <SectionTitle>Gurmukhi</SectionTitle>
          <Labelled label="Gurmukhi font">
            <ChipRow options={GURMUKHI_FONTS.map((f) => ({ value: f.id, label: f.label }))} value={settings.gurmukhiFont} onChange={(gurmukhiFont) => update({ gurmukhiFont })} />
          </Labelled>
          <Stepper label="Gurmukhi size" value={settings.gurmukhiSize} onChange={(gurmukhiSize) => update({ gurmukhiSize })} />
          <ColourRow label="Gurmukhi colour" value={settings.gurmukhiColor} themeColour={theme.gurbani} onChange={(gurmukhiColor) => update({ gurmukhiColor })} />
        </>
      ) : null}

      {showsHindi ? (
        <>
          <SectionTitle>Hindi</SectionTitle>
          <Labelled label="Hindi font">
            <ChipRow options={HINDI_FONTS.map((f) => ({ value: f.id, label: f.label }))} value={settings.hindiFont} onChange={(hindiFont) => update({ hindiFont })} />
          </Labelled>
          <Stepper label="Hindi size" value={settings.hindiSize} onChange={(hindiSize) => update({ hindiSize })} />
          <ColourRow label="Hindi colour" value={settings.hindiColor} themeColour={theme.hindi} onChange={(hindiColor) => update({ hindiColor })} />
        </>
      ) : null}

      <SectionTitle>Gurbani display</SectionTitle>
      <ToggleRow label="Larivaar (words joined)" value={settings.larivaar} onChange={(larivaar) => update({ larivaar })} />
      <ToggleRow label="Colour vishraam (pauses)" value={settings.showVishraam} onChange={(showVishraam) => update({ showVishraam })} />
      <ToggleRow label="English transliteration" value={settings.showTransliteration} onChange={(showTransliteration) => update({ showTransliteration })} />

      <SectionTitle>Translations and teeka</SectionTitle>
      {(Object.keys(TRANSLATION_LABELS) as TranslationKey[]).map((key) => (
        <ToggleRow key={key} label={TRANSLATION_LABELS[key]} value={settings.translations.includes(key)} onChange={(isOn) => toggleTranslation(key, isOn)} />
      ))}
      <Stepper label="Translation size" value={settings.translationSize} onChange={(translationSize) => update({ translationSize })} />

      <SectionTitle>View</SectionTitle>
      <Labelled label="Search / Bani / Pothi view type">
        <ChipRow options={VIEWS} value={settings.readingView} onChange={(readingView) => update({ readingView })} />
      </Labelled>
      <ToggleRow label="Granth view border" value={settings.granthBorder} onChange={(granthBorder) => update({ granthBorder })} />
      <Stepper label="Auto scroll speed" step={1} min={MIN_SPEED} max={MAX_SPEED} value={settings.autoScrollSpeed} onChange={(autoScrollSpeed) => update({ autoScrollSpeed })} />
      <ToggleRow label="Keep screen on while reading" value={settings.keepScreenOn} onChange={(keepScreenOn) => update({ keepScreenOn })} />
    </>
  );
}

/** Everything about how searching works: search type, matching, granths, results and keyboard. */
export function SearchSettings() {
  const [settings, update] = useSettings();

  const toggleSource = (source: SourceId, isOn: boolean) => {
    const next = ALL_SOURCES.filter((s) => (s === source ? isOn : settings.sources.includes(s)));
    if (next.length > 0) update({ sources: next });
  };

  return (
    <>
      <SectionTitle>Search</SectionTitle>
      <Labelled label="Search by">
        <ChipRow options={SEARCH_MODES} value={settings.searchMode} onChange={(searchMode) => update({ searchMode })} />
      </Labelled>
      <Labelled label="Query format">
        <ChipRow options={QUERY_FORMATS} value={settings.matchPosition} onChange={(matchPosition) => update({ matchPosition })} />
      </Labelled>
      <ToggleRow label="Fuzzy word matching (ignores vowel signs)" value={settings.fuzzy} onChange={(fuzzy) => update({ fuzzy })} />
      <Labelled label="Main search max hits">
        <ChipRow options={MAX_HITS_CHOICES.map((n) => ({ value: n, label: String(n) }))} value={settings.maxHits} onChange={(maxHits) => update({ maxHits })} />
      </Labelled>
      <ToggleRow label="One result per shabad" value={settings.onePerShabad} onChange={(onePerShabad) => update({ onePerShabad })} />

      <SectionTitle>Granths to search</SectionTitle>
      {ALL_SOURCES.map((source) => (
        <ToggleRow key={source} label={SOURCE_NAMES[source].full} value={settings.sources.includes(source)} onChange={(isOn) => toggleSource(source, isOn)} />
      ))}

      <SectionTitle>Keyboard</SectionTitle>
      <ToggleRow label="Enable built-in keyboard" value={settings.builtinKeyboard} onChange={(builtinKeyboard) => update({ builtinKeyboard })} />
      <Labelled label="Keyboard language">
        <ChipRow options={KEYBOARD_LANGUAGES} value={settings.keyboardLanguage} onChange={(keyboardLanguage) => update({ keyboardLanguage })} />
      </Labelled>
    </>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  labelled: { paddingVertical: Spacing.two, gap: Spacing.one },
  caption: { paddingHorizontal: Spacing.three },
  chips: { gap: Spacing.two, paddingVertical: 2, paddingHorizontal: Spacing.three, alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  grow: { flex: 1 },
  swatchRing: { borderWidth: 2, borderRadius: SWATCH, padding: 2 },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  swatchMark: { fontWeight: '700' },
});
