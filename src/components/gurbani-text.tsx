/** Renders Gurbani (a line or a gutka line) following the reading settings. */
import { StyleSheet, Text, View } from 'react-native';

import { GurbaniFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ShabadLine } from '@/lib/db/content';
import { toDisplayWords, wordSeparator } from '@/lib/gurmukhi/display';
import { TRANSLATION_LABELS, type Settings, type TranslationKey } from '@/lib/settings';
import { useSettings } from '@/providers/app-data';

export function GurbaniText({ line, isHeading = false, isHighlighted = false }: { line: string; isHeading?: boolean; isHighlighted?: boolean }) {
  const theme = useTheme();
  const [settings] = useSettings();
  const options = { hindiScript: settings.hindiScript, larivaar: settings.larivaar };
  const words = toDisplayWords(line, options);
  const separator = wordSeparator(options);
  const fontFamily = settings.hindiScript ? GurbaniFonts.devanagari : isHeading ? GurbaniFonts.gurmukhiBold : GurbaniFonts.gurmukhi;
  const size = isHeading ? settings.gurmukhiSize + 2 : settings.gurmukhiSize;

  const colorFor = (vishraam: string): string => {
    if (!settings.showVishraam) return isHighlighted ? theme.accent : theme.gurbani;
    if (vishraam === 'long') return theme.vishraamLong;
    if (vishraam === 'short') return theme.vishraamShort;
    return isHighlighted ? theme.accent : theme.gurbani;
  };

  return (
    <Text style={{ fontFamily, fontSize: size, lineHeight: Math.round(size * 1.6), textAlign: isHeading ? 'center' : 'left' }}>
      {words.map((word, index) => (
        <Text key={`${index}-${word.text}`} style={{ color: colorFor(word.vishraam) }}>
          {word.text}
          {index < words.length - 1 ? separator : ''}
        </Text>
      ))}
    </Text>
  );
}

function translationText(line: ShabadLine, key: TranslationKey): string | null {
  return line[key];
}

function Translation({ text, label, settings, isPunjabi }: { text: string; label: string; settings: Settings; isPunjabi: boolean }) {
  const theme = useTheme();
  const fontFamily = isPunjabi ? GurbaniFonts.gurmukhi : undefined;
  return (
    <View style={styles.translation}>
      <Text style={[styles.translationLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={{ color: theme.text, fontSize: settings.translationSize, lineHeight: Math.round(settings.translationSize * 1.5), fontFamily }}>
        {text}
      </Text>
    </View>
  );
}

const PUNJABI_KEYS: readonly TranslationKey[] = ['pa', 'pa_arth', 'pa_bhav', 'faridkot'];

/** One line of a shabad with transliteration and the translations the user has switched on. */
export function ShabadLineView({ line, isHighlighted }: { line: ShabadLine; isHighlighted: boolean }) {
  const theme = useTheme();
  const [settings] = useSettings();
  const translations = settings.translations
    .map((key) => ({ key, text: translationText(line, key) }))
    .filter((t): t is { key: TranslationKey; text: string } => Boolean(t.text));

  return (
    <View style={[styles.line, isHighlighted && { backgroundColor: theme.accentSoft, borderLeftColor: theme.accent }]}>
      <GurbaniText line={line.gurmukhi} isHighlighted={isHighlighted} />
      {settings.showTransliteration && line.translit ? (
        <Text style={[styles.translit, { color: theme.textSecondary, fontSize: settings.translationSize }]}>{line.translit}</Text>
      ) : null}
      {translations.map(({ key, text }) => (
        <Translation
          key={key}
          text={text}
          label={TRANSLATION_LABELS[key].split(' — ')[0]}
          settings={settings}
          isPunjabi={PUNJABI_KEYS.includes(key)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    gap: Spacing.one,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  translit: { fontStyle: 'italic' },
  translation: { marginTop: Spacing.one },
  translationLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 1 },
});
