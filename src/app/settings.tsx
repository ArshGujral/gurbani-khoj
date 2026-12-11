/** Settings: the same options as Gurbani Searcher's preferences, grouped the same way. */
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { GurbaniText } from '@/components/gurbani-text';
import { Button, Card, Chip, ListRow, Screen, SectionTitle, Segmented, ToggleRow, Txt } from '@/components/ui';
import { GURMUKHI_FONTS, HINDI_FONTS } from '@/constants/fonts';
import { Spacing } from '@/constants/theme';
import { confirmAction } from '@/lib/dialogs';
import {
  DEFAULT_SETTINGS,
  MAX_HITS_CHOICES,
  TRANSLATION_LABELS,
  type FavoritesGroupBy,
  type KeyboardLanguage,
  type ReadingView,
  type Settings,
  type ShabadLanguage,
  type ShareFormat,
  type ThemePreference,
  type TranslationKey,
} from '@/lib/settings';
import type { MatchPosition } from '@/lib/search/query';
import { useSettings } from '@/providers/app-data';

const THEMES = [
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

const KEYBOARD_LANGUAGES = [
  { value: 'gurmukhi', label: 'Gurmukhi' },
  { value: 'hindi', label: 'Hindi' },
] as const satisfies readonly { value: KeyboardLanguage; label: string }[];

const QUERY_FORMATS = [
  { value: 'anywhere', label: 'Anywhere (*abc*)' },
  { value: 'start', label: 'Starts with (abc*)' },
  { value: 'exact', label: 'Exact' },
] as const satisfies readonly { value: MatchPosition; label: string }[];

const VIEWS = [
  { value: 'autoscroll', label: 'AutoScroll View' },
  { value: 'granth', label: 'Granth View' },
] as const satisfies readonly { value: ReadingView; label: string }[];

const FAVORITE_FIELDS = [
  { value: 'shabad', label: 'Shabad' },
  { value: 'raag', label: 'Raag' },
  { value: 'author', label: 'Author' },
  { value: 'tag', label: 'Custom Tag' },
] as const satisfies readonly { value: FavoritesGroupBy; label: string }[];

const SHARE_FORMATS = [
  { value: 'image', label: 'Image' },
  { value: 'text', label: 'Text' },
] as const satisfies readonly { value: ShareFormat; label: string }[];

const SAMPLE = 'ਰਸਨਾ ਜਪਤੀ ਤੂਹੀ ਤੂਹੀ ॥';
const SIZE_STEP = 2;
const MIN_SPEED = 1;
const MAX_SPEED = 10;

function Stepper({ label, value, onChange, step = SIZE_STEP }: { label: string; value: number; onChange: (value: number) => void; step?: number }) {
  return (
    <View style={styles.stepper}>
      <Txt style={styles.grow}>{`${label}: ${value}`}</Txt>
      <Button kind="quiet" label="−" onPress={() => onChange(value - step)} />
      <Button kind="quiet" label="+" onPress={() => onChange(value + step)} />
    </View>
  );
}

function ChipRow<T extends string | number>({ options, value, onChange }: { options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {options.map((o) => (
        <Chip key={String(o.value)} label={o.label} isSelected={o.value === value} onPress={() => onChange(o.value)} />
      ))}
    </ScrollView>
  );
}

function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.labelled}>
      <Txt kind="caption" style={styles.caption}>
        {label}
      </Txt>
      {children}
    </View>
  );
}

/** Dark Cursive is the Dark theme with the Raajaa font, as in the original app. */
function themeChange(theme: ThemePreference): Partial<Settings> {
  if (theme === 'dark-cursive') return { theme, gurmukhiFont: 'raajaa' };
  return { theme, gurmukhiFont: 'amarlipi' };
}

export default function SettingsScreen() {
  const router = useRouter();
  const [settings, update] = useSettings();

  const toggleTranslation = (key: TranslationKey, isOn: boolean) => {
    const order = Object.keys(TRANSLATION_LABELS) as TranslationKey[];
    const next = isOn ? [...settings.translations, key] : settings.translations.filter((k) => k !== key);
    update({ translations: order.filter((k) => next.includes(k)) });
  };

  const reset = async () => {
    if (!(await confirmAction('Reset settings?', 'All settings go back to their defaults. Favorites and history stay.', 'Reset'))) return;
    update({ ...DEFAULT_SETTINGS, sources: [...DEFAULT_SETTINGS.sources], translations: [...DEFAULT_SETTINGS.translations], baniOrder: [] });
  };

  return (
    <Screen scroll>
      <Card style={styles.preview}>
        <GurbaniText line={SAMPLE} />
      </Card>

      <SectionTitle>Theme</SectionTitle>
      <ChipRow options={THEMES} value={settings.theme} onChange={(theme) => update(themeChange(theme))} />

      <SectionTitle>Shabad language and fonts</SectionTitle>
      <View style={styles.padded}>
        <Segmented options={LANGUAGES} value={settings.shabadLanguage} onChange={(shabadLanguage) => update({ shabadLanguage })} />
      </View>
      <Labelled label="Gurmukhi font">
        <ChipRow options={GURMUKHI_FONTS.map((f) => ({ value: f.id, label: f.label }))} value={settings.gurmukhiFont} onChange={(gurmukhiFont) => update({ gurmukhiFont })} />
      </Labelled>
      <Labelled label="Hindi font">
        <ChipRow options={HINDI_FONTS.map((f) => ({ value: f.id, label: f.label }))} value={settings.hindiFont} onChange={(hindiFont) => update({ hindiFont })} />
      </Labelled>
      <ToggleRow label="Larivaar (words joined)" value={settings.larivaar} onChange={(larivaar) => update({ larivaar })} />
      <ToggleRow label="Colour vishraam (pauses)" value={settings.showVishraam} onChange={(showVishraam) => update({ showVishraam })} />
      <ToggleRow label="English transliteration" value={settings.showTransliteration} onChange={(showTransliteration) => update({ showTransliteration })} />
      <Stepper label="Gurbani size" value={settings.gurmukhiSize} onChange={(gurmukhiSize) => update({ gurmukhiSize })} />

      <SectionTitle>Translations and teeka</SectionTitle>
      {(Object.keys(TRANSLATION_LABELS) as TranslationKey[]).map((key) => (
        <ToggleRow key={key} label={TRANSLATION_LABELS[key]} value={settings.translations.includes(key)} onChange={(isOn) => toggleTranslation(key, isOn)} />
      ))}
      <Stepper label="Translation size" value={settings.translationSize} onChange={(translationSize) => update({ translationSize })} />

      <SectionTitle>Keyboard</SectionTitle>
      <ToggleRow label="Enable built-in keyboard" value={settings.builtinKeyboard} onChange={(builtinKeyboard) => update({ builtinKeyboard })} />
      <Labelled label="Keyboard language">
        <ChipRow options={KEYBOARD_LANGUAGES} value={settings.keyboardLanguage} onChange={(keyboardLanguage) => update({ keyboardLanguage })} />
      </Labelled>

      <SectionTitle>Search</SectionTitle>
      <Labelled label="Query format">
        <ChipRow options={QUERY_FORMATS} value={settings.matchPosition} onChange={(matchPosition) => update({ matchPosition })} />
      </Labelled>
      <Labelled label="Main search max hits">
        <ChipRow options={MAX_HITS_CHOICES.map((n) => ({ value: n, label: String(n) }))} value={settings.maxHits} onChange={(maxHits) => update({ maxHits })} />
      </Labelled>
      <ToggleRow label="One result per shabad" value={settings.onePerShabad} onChange={(onePerShabad) => update({ onePerShabad })} />

      <SectionTitle>View options</SectionTitle>
      <Labelled label="Search / Bani / Pothi view type">
        <ChipRow options={VIEWS} value={settings.readingView} onChange={(readingView) => update({ readingView })} />
      </Labelled>
      <ToggleRow label="Granth view border" value={settings.granthBorder} onChange={(granthBorder) => update({ granthBorder })} />
      <Stepper
        label="Auto scroll speed"
        step={1}
        value={settings.autoScrollSpeed}
        onChange={(v) => update({ autoScrollSpeed: Math.max(MIN_SPEED, Math.min(MAX_SPEED, v)) })}
      />
      <ToggleRow label="Keep screen on while reading" value={settings.keepScreenOn} onChange={(keepScreenOn) => update({ keepScreenOn })} />

      <SectionTitle>Favorites and sharing</SectionTitle>
      <Labelled label="Favorites field (group saved shabads by)">
        <ChipRow options={FAVORITE_FIELDS} value={settings.favoritesGroupBy} onChange={(favoritesGroupBy) => update({ favoritesGroupBy })} />
      </Labelled>
      <Labelled label="Share format">
        <ChipRow options={SHARE_FORMATS} value={settings.shareFormat} onChange={(shareFormat) => update({ shareFormat })} />
      </Labelled>

      <SectionTitle>Sunder Gutka</SectionTitle>
      <ListRow title="Customize bani order" subtitle="Move banis up or down on the Nitnem tab" onPress={() => router.push({ pathname: '/gutka', params: { edit: '1' } })} />

      <SectionTitle>About</SectionTitle>
      <ListRow title="Help" onPress={() => router.push('/help')} />
      <ListRow title="Credits" subtitle="Surinder Pal Singh (Gurbani Searcher) and every data source" onPress={() => router.push('/credits')} />

      <View style={styles.padded}>
        <Button kind="quiet" label="Reset to defaults" onPress={reset} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { margin: Spacing.three },
  padded: { padding: Spacing.three },
  labelled: { paddingVertical: Spacing.two, gap: Spacing.one },
  caption: { paddingHorizontal: Spacing.three },
  chips: { gap: Spacing.two, paddingVertical: 2, paddingHorizontal: Spacing.three },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  grow: { flex: 1 },
});
