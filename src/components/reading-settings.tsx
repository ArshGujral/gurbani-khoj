/**
 * The reading options (theme, script, fonts, sizes, translations, view). Gurbani colours are fixed by the theme. Shown on the
 * Settings screen and in the floating panel of every reading screen; changes apply at once.
 */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ActionIcon } from '@/components/tile-icon';
import { Button, Chip, SectionTitle, Segmented, ToggleRow, Txt } from '@/components/ui';
import { glass, selectedGlass } from '@/constants/glass';
import { GURMUKHI_FONTS, HINDI_FONTS } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ALL_SOURCES, type SourceId } from '@/lib/db/types';
import type { MatchPosition, SearchMode } from '@/lib/search/query';
import {
  FONT_MAX,
  FONT_MIN,
  MAX_HITS_CHOICES,
  type KeyboardLanguage,
  TRANSLATION_LABELS,
  type ReadingView,
  type Settings,
  type ShabadLanguage,
  type TextAlignment,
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

/** Search types and match positions: the same words on the Search screen and in Settings. */
export const SEARCH_MODES = [
  { value: 'first-letters', label: 'First letters' },
  { value: 'words', label: 'Words' },
  { value: 'ang', label: 'Ang' },
] as const satisfies readonly { value: SearchMode; label: string }[];

export const MATCH_POSITIONS = [
  { value: 'start', label: 'Starts with' },
  { value: 'anywhere', label: 'Anywhere' },
  { value: 'exact', label: 'Exact' },
] as const satisfies readonly { value: MatchPosition; label: string }[];

const KEYBOARD_LANGUAGES = [
  { value: 'gurmukhi', label: 'Gurmukhi' },
  { value: 'hindi', label: 'Hindi' },
] as const satisfies readonly { value: KeyboardLanguage; label: string }[];

const ALIGNMENTS = [
  { value: 'left', label: 'Align left', icon: 'align-left' },
  { value: 'center', label: 'Centre', icon: 'align-center' },
  { value: 'right', label: 'Align right', icon: 'align-right' },
] as const satisfies readonly { value: TextAlignment; label: string; icon: string }[];

const SIZE_STEP = 2;
const MIN_SPEED = 1;
const MAX_SPEED = 10;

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

/** Left, centre or right, as three icon buttons side by side like a word processor's toolbar. */
export function AlignmentButtons({ value, onChange }: { value: TextAlignment; onChange: (value: TextAlignment) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.alignRow}>
      <Txt style={styles.grow}>Alignment</Txt>
      <View role="radiogroup" aria-label="Alignment" style={[styles.alignGroup, glass(theme)]}>
        {ALIGNMENTS.map((option) => {
          const isSelected = option.value === value;
          return (
            <Pressable
              key={option.value}
              role="radio"
              aria-checked={isSelected}
              accessibilityLabel={option.label}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [styles.alignButton, isSelected && selectedGlass(theme), pressed && styles.pressed]}>
              <ActionIcon name={option.icon} size={22} color={isSelected ? theme.onInk : theme.text} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Dark Cursive is the Dark theme with the Raajaa font, as in the original app. */
export function themeChange(theme: ThemePreference): Partial<Settings> {
  if (theme === 'dark-cursive') return { theme, gurmukhiFont: 'raajaa' };
  return { theme, gurmukhiFont: 'amarlipi' };
}

/** Everything about how Gurbani is shown. */
export function ReadingSettings() {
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
        </>
      ) : null}

      {showsHindi ? (
        <>
          <SectionTitle>Hindi</SectionTitle>
          <Labelled label="Hindi font">
            <ChipRow options={HINDI_FONTS.map((f) => ({ value: f.id, label: f.label }))} value={settings.hindiFont} onChange={(hindiFont) => update({ hindiFont })} />
          </Labelled>
          <Stepper label="Hindi size" value={settings.hindiSize} onChange={(hindiSize) => update({ hindiSize })} />
        </>
      ) : null}

      <SectionTitle>Gurbani display</SectionTitle>
      <AlignmentButtons value={settings.textAlign} onChange={(textAlign) => update({ textAlign })} />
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
      <ToggleRow label="Auto scroll button" value={settings.autoScroll} onChange={(autoScroll) => update({ autoScroll })} />
      {settings.autoScroll ? (
        <Stepper label="Auto scroll speed" step={1} min={MIN_SPEED} max={MAX_SPEED} value={settings.autoScrollSpeed} onChange={(autoScrollSpeed) => update({ autoScrollSpeed })} />
      ) : null}
      <ToggleRow label="Keep screen on while reading" value={settings.keepScreenOn} onChange={(keepScreenOn) => update({ keepScreenOn })} />
    </>
  );
}

/**
 * Everything about how searching works: search type, matching, granths, results and keyboard.
 * `isCompact` (the Search screen's sheet) leaves out what the Search screen's filter panel already has.
 */
export function SearchSettings({ isCompact = false }: { isCompact?: boolean }) {
  const [settings, update] = useSettings();

  const toggleSource = (source: SourceId, isOn: boolean) => {
    const next = ALL_SOURCES.filter((s) => (s === source ? isOn : settings.sources.includes(s)));
    if (next.length > 0) update({ sources: next });
  };

  return (
    <>
      <SectionTitle>{isCompact ? 'Results' : 'Search'}</SectionTitle>
      {isCompact ? null : (
        <>
          <Labelled label="Search by">
            <ChipRow options={SEARCH_MODES} value={settings.searchMode} onChange={(searchMode) => update({ searchMode })} />
          </Labelled>
          <Labelled label="Match">
            <ChipRow options={MATCH_POSITIONS} value={settings.matchPosition} onChange={(matchPosition) => update({ matchPosition })} />
          </Labelled>
          <ToggleRow label="Fuzzy (Words search; ignores vowel signs)" value={settings.fuzzy} onChange={(fuzzy) => update({ fuzzy })} />
        </>
      )}
      <Labelled label="Main search max hits">
        <ChipRow options={MAX_HITS_CHOICES.map((n) => ({ value: n, label: String(n) }))} value={settings.maxHits} onChange={(maxHits) => update({ maxHits })} />
      </Labelled>
      <ToggleRow label="One result per shabad" value={settings.onePerShabad} onChange={(onePerShabad) => update({ onePerShabad })} />

      {isCompact ? null : (
        <>
          <SectionTitle>Granths to search</SectionTitle>
          {ALL_SOURCES.map((source) => (
            <ToggleRow key={source} label={SOURCE_NAMES[source].full} value={settings.sources.includes(source)} onChange={(isOn) => toggleSource(source, isOn)} />
          ))}
        </>
      )}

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
  alignRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  alignGroup: { flexDirection: 'row', padding: 3, gap: 2, borderRadius: Radius.medium },
  // 44px targets
  alignButton: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.small, borderWidth: 1, borderColor: 'transparent' },
  pressed: { opacity: 0.7 },
});
