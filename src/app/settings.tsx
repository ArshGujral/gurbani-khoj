import { StyleSheet, View } from 'react-native';

import { GurbaniText } from '@/components/gurbani-text';
import { Button, Card, Screen, SectionTitle, Segmented, ToggleRow, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { DEFAULT_SETTINGS, TRANSLATION_LABELS, type ThemePreference, type TranslationKey } from '@/lib/settings';
import { useSettings } from '@/providers/app-data';

const THEMES = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const satisfies readonly { value: ThemePreference; label: string }[];

const SAMPLE = 'ਰਸਨਾ ਜਪਤੀ, ਤੂਹੀ ਤੂਹੀ ॥';
const SIZE_STEP = 2;

function SizeStepper({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <View style={styles.stepper}>
      <Txt style={styles.stepperLabel}>{`${label}: ${value}`}</Txt>
      <Button kind="quiet" label="A−" onPress={() => onChange(value - SIZE_STEP)} />
      <Button kind="quiet" label="A+" onPress={() => onChange(value + SIZE_STEP)} />
    </View>
  );
}

export default function SettingsScreen() {
  const [settings, update] = useSettings();

  const toggleTranslation = (key: TranslationKey, isOn: boolean) => {
    const order = Object.keys(TRANSLATION_LABELS) as TranslationKey[];
    const next = isOn ? [...settings.translations, key] : settings.translations.filter((k) => k !== key);
    update({ translations: order.filter((k) => next.includes(k)) });
  };

  return (
    <Screen scroll>
      <Card style={styles.preview}>
        <GurbaniText line={SAMPLE} />
      </Card>

      <SectionTitle>Gurbani</SectionTitle>
      <ToggleRow label="Show in Hindi (Devanagari) script" value={settings.hindiScript} onChange={(hindiScript) => update({ hindiScript })} />
      <ToggleRow label="Larivaar (words joined)" value={settings.larivaar} onChange={(larivaar) => update({ larivaar })} />
      <ToggleRow label="Colour vishraam (pauses)" value={settings.showVishraam} onChange={(showVishraam) => update({ showVishraam })} />
      <ToggleRow label="English transliteration" value={settings.showTransliteration} onChange={(showTransliteration) => update({ showTransliteration })} />
      <SizeStepper label="Gurbani size" value={settings.gurmukhiSize} onChange={(gurmukhiSize) => update({ gurmukhiSize })} />

      <SectionTitle>Translations and teeka</SectionTitle>
      {(Object.keys(TRANSLATION_LABELS) as TranslationKey[]).map((key) => (
        <ToggleRow key={key} label={TRANSLATION_LABELS[key]} value={settings.translations.includes(key)} onChange={(isOn) => toggleTranslation(key, isOn)} />
      ))}
      <SizeStepper label="Translation size" value={settings.translationSize} onChange={(translationSize) => update({ translationSize })} />

      <SectionTitle>Search</SectionTitle>
      <ToggleRow label="One result per shabad" value={settings.onePerShabad} onChange={(onePerShabad) => update({ onePerShabad })} />

      <SectionTitle>Display</SectionTitle>
      <View style={styles.padded}>
        <Segmented options={THEMES} value={settings.theme} onChange={(theme) => update({ theme })} />
      </View>
      <ToggleRow label="Keep screen on while reading" value={settings.keepScreenOn} onChange={(keepScreenOn) => update({ keepScreenOn })} />

      <View style={styles.padded}>
        <Button kind="quiet" label="Reset to defaults" onPress={() => update({ ...DEFAULT_SETTINGS, sources: [...DEFAULT_SETTINGS.sources], translations: [...DEFAULT_SETTINGS.translations] })} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { margin: Spacing.three },
  padded: { padding: Spacing.three },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  stepperLabel: { flex: 1 },
});
