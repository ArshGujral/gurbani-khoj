/** Renders Gurbani (a line or a gutka line) following the reading settings: script, font, larivaar, vishraam. */
import { StyleSheet, Text, View } from 'react-native';

import { gurmukhiFamily, hindiFamily } from '@/constants/fonts';
import { GurbaniFonts, Spacing, type Palette } from '@/constants/theme';
import { useLoadedFont } from '@/hooks/use-font';
import { useTheme } from '@/hooks/use-theme';
import type { ShabadLine } from '@/lib/db/content';
import { toDisplayWords, wordSeparator } from '@/lib/gurmukhi/display';
import { unicodeToAscii } from '@/lib/gurmukhi/unicode-to-ascii';
import { THEME_COLOUR, TRANSLATION_LABELS, type Settings, type TranslationKey } from '@/lib/settings';
import { useSettings } from '@/providers/app-data';

type Script = 'gurmukhi' | 'hindi';

/** The loaded classic fonts for Gurmukhi and Hindi, or null while loading / when Unicode is chosen. */
export function useGurbaniFonts(): { gurmukhi: string | null; hindi: string | null } {
  const [settings] = useSettings();
  const gurmukhi = useLoadedFont(gurmukhiFamily(settings.gurmukhiFont));
  const hindi = useLoadedFont(hindiFamily(settings.hindiFont));
  return { gurmukhi, hindi };
}

interface ScriptLineProps {
  line: string;
  script: Script;
  asciiFamily: string | null;
  isHeading: boolean;
  isHighlighted: boolean;
}

function ScriptLine({ line, script, asciiFamily, isHeading, isHighlighted }: ScriptLineProps) {
  const theme = useTheme();
  const [settings] = useSettings();
  const isAscii = asciiFamily !== null;
  const options = { hindiScript: script === 'hindi' && !isAscii, larivaar: settings.larivaar };
  const words = toDisplayWords(line, options);
  const separator = wordSeparator(options);
  const unicodeFamily = script === 'hindi' ? GurbaniFonts.devanagari : isHeading ? GurbaniFonts.gurmukhiBold : GurbaniFonts.gurmukhi;
  const fontFamily = asciiFamily ?? unicodeFamily;
  // the classic fonts draw smaller than Noto at the same size
  const scriptSize = script === 'hindi' ? settings.hindiSize : settings.gurmukhiSize;
  const size = (isHeading ? scriptSize + 2 : scriptSize) + (isAscii ? 4 : 0);
  const chosenColour = script === 'hindi' ? settings.hindiColor : settings.gurmukhiColor;
  const themeColour = script === 'hindi' ? theme.hindi : theme.gurbani;
  const baseColor = chosenColour === THEME_COLOUR ? themeColour : chosenColour;

  const colorFor = (vishraam: string): string => {
    if (isHighlighted) return theme.accent;
    if (!settings.showVishraam) return baseColor;
    if (vishraam === 'long') return theme.vishraamLong;
    if (vishraam === 'short') return theme.vishraamShort;
    return baseColor;
  };

  return (
    <Text style={{ fontFamily, fontSize: size, lineHeight: Math.round(size * 1.5), textAlign: isHeading ? 'center' : 'left' }}>
      {words.map((word, index) => (
        <Text key={`${index}-${word.text}`} style={{ color: colorFor(word.vishraam) }}>
          {isAscii ? unicodeToAscii(word.text) : word.text}
          {index < words.length - 1 ? separator : ''}
        </Text>
      ))}
    </Text>
  );
}

/** One line of Gurbani in Gurmukhi, Hindi or both, as chosen in Settings. */
export function GurbaniText({ line, isHeading = false, isHighlighted = false }: { line: string; isHeading?: boolean; isHighlighted?: boolean }) {
  const [settings] = useSettings();
  const fonts = useGurbaniFonts();
  const scripts: Script[] = settings.shabadLanguage === 'both' ? ['gurmukhi', 'hindi'] : [settings.shabadLanguage];
  return (
    <>
      {scripts.map((script) => (
        <ScriptLine
          key={script}
          line={line}
          script={script}
          asciiFamily={script === 'hindi' ? fonts.hindi : fonts.gurmukhi}
          isHeading={isHeading}
          isHighlighted={isHighlighted}
        />
      ))}
    </>
  );
}

const PUNJABI_KEYS: readonly TranslationKey[] = ['pa', 'pa_arth', 'pa_bhav', 'faridkot'];
const HINDI_KEYS: readonly TranslationKey[] = ['hi', 'hi_arth', 'hi_bhav'];

function translationStyle(key: TranslationKey, theme: Palette): { color: string; fontFamily?: string } {
  if (PUNJABI_KEYS.includes(key)) return { color: theme.translationPunjabi, fontFamily: GurbaniFonts.gurmukhi };
  if (HINDI_KEYS.includes(key)) return { color: theme.translationHindi, fontFamily: GurbaniFonts.devanagari };
  return { color: theme.translationEnglish };
}

function Translation({ text, translationKey, settings }: { text: string; translationKey: TranslationKey; settings: Settings }) {
  const theme = useTheme();
  return (
    <View style={styles.translation}>
      <Text style={[styles.translationLabel, { color: theme.textSecondary }]}>{TRANSLATION_LABELS[translationKey].split(' — ')[0]}</Text>
      <Text style={[{ fontSize: settings.translationSize, lineHeight: Math.round(settings.translationSize * 1.5) }, translationStyle(translationKey, theme)]}>
        {text}
      </Text>
    </View>
  );
}

/** One line of a shabad with transliteration and the translations the user has switched on. */
export function ShabadLineView({ line, isHighlighted }: { line: ShabadLine; isHighlighted: boolean }) {
  const theme = useTheme();
  const [settings] = useSettings();
  const translations = settings.translations
    .map((key) => ({ key, text: line[key] }))
    .filter((t): t is { key: TranslationKey; text: string } => Boolean(t.text));

  return (
    <View style={[styles.line, isHighlighted && { backgroundColor: theme.backgroundSelected, borderLeftColor: theme.accent }]}>
      <GurbaniText line={line.gurmukhi} />
      {settings.showTransliteration && line.translit ? (
        <Text style={[styles.translit, { color: theme.textSecondary, fontSize: settings.translationSize }]}>{line.translit}</Text>
      ) : null}
      {translations.map(({ key, text }) => (
        <Translation key={key} text={text} translationKey={key} settings={settings} />
      ))}
    </View>
  );
}

/**
 * Granth view: Gurbani only, the lines flowing on like a page of a pothi, optionally in a border.
 * Tapping a line is not needed here, so the whole page is one block of text.
 */
export function GranthPage({ lines, highlightId }: { lines: readonly { id: number; gurmukhi: string }[]; highlightId?: number | null }) {
  const theme = useTheme();
  const [settings] = useSettings();
  return (
    <View style={[styles.granth, settings.granthBorder && { borderColor: theme.accent, borderWidth: 2 }]}>
      {lines.map((l) => (
        <GurbaniText key={l.id} line={l.gurmukhi} isHighlighted={l.id === highlightId} />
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
  granth: { margin: Spacing.three, padding: Spacing.three, gap: Spacing.two, borderRadius: 4 },
});
