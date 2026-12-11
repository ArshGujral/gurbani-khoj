/** Renders Gurbani (a line or a gutka line) following the reading settings: script, font, larivaar, vishraam. */
import { Platform, StyleSheet, Text, View, type TextStyle } from 'react-native';

import { gurmukhiFamily } from '@/constants/fonts';
import { GurbaniFonts, Radius, Spacing, type Palette } from '@/constants/theme';
import { useLoadedFont } from '@/hooks/use-font';
import { useTheme } from '@/hooks/use-theme';
import type { ShabadLine } from '@/lib/db/content';
import { toDisplayWords, wordSeparator } from '@/lib/gurmukhi/display';
import { onkarCode } from '@/lib/gurmukhi/font-codes';
import { unicodeToAscii } from '@/lib/gurmukhi/unicode-to-ascii';
import { TRANSLATION_LABELS, type Settings, type TranslationKey } from '@/lib/settings';
import { useSettings } from '@/providers/app-data';

type Script = 'gurmukhi' | 'hindi';

/**
 * The loaded classic Gurmukhi font, or null while loading / when Unicode is chosen. Hindi is always
 * Unicode Devanagari (see constants/fonts.ts).
 */
export function useGurbaniFonts(): { gurmukhi: string | null } {
  const [settings] = useSettings();
  return { gurmukhi: useLoadedFont(gurmukhiFamily(settings.gurmukhiFont)) };
}

interface ScriptLineProps {
  line: string;
  script: Script;
  asciiFamily: string | null;
  isHeading: boolean;
  isHighlighted: boolean;
  /** Reading views follow the alignment chosen in Aa (centred by default); lists keep to the left. */
  followsAlignment: boolean;
  matchedWords?: ReadonlySet<number>;
}

/** A thin kesri underline under the words the search matched (kesri as an edge, not a fill). */
function matchStyle(theme: Palette): TextStyle {
  const web = Platform.OS === 'web' ? { textDecorationThickness: 2, textUnderlineOffset: 5 } : {};
  return { textDecorationLine: 'underline', textDecorationColor: theme.accent, ...web } as TextStyle;
}

function ScriptLine({ line, script, asciiFamily, isHeading, isHighlighted, followsAlignment, matchedWords }: ScriptLineProps) {
  const theme = useTheme();
  const [settings] = useSettings();
  const isAscii = asciiFamily !== null;
  const onkar = onkarCode(asciiFamily);
  const options = { hindiScript: script === 'hindi' && !isAscii, larivaar: settings.larivaar };
  const words = toDisplayWords(line, options);
  const separator = wordSeparator(options);
  const unicodeFamily = script === 'hindi' ? GurbaniFonts.devanagari : isHeading ? GurbaniFonts.gurmukhiBold : GurbaniFonts.gurmukhi;
  const fontFamily = asciiFamily ?? unicodeFamily;
  // the classic fonts draw smaller than Noto at the same size
  const scriptSize = script === 'hindi' ? settings.hindiSize : settings.gurmukhiSize;
  const size = (isHeading ? scriptSize + 2 : scriptSize) + (isAscii ? 4 : 0);
  // fixed per theme, so Gurmukhi and Hindi always look different
  const baseColor = script === 'hindi' ? theme.hindi : theme.gurbani;

  const colorFor = (vishraam: string): string => {
    if (!settings.showVishraam) return baseColor;
    if (vishraam === 'long') return theme.vishraamLong;
    if (vishraam === 'short') return theme.vishraamShort;
    return baseColor;
  };

  return (
    <Text
      style={[
        { fontFamily, fontSize: size, lineHeight: Math.round(size * 1.5), textAlign: isHeading ? 'center' : followsAlignment ? settings.textAlign : 'left' },
        isHighlighted && { backgroundColor: theme.accentSoft },
      ]}>
      {words.map((word, index) => (
        <Text key={`${index}-${word.text}`} style={[{ color: colorFor(word.vishraam) }, matchedWords?.has(index) && matchStyle(theme)]}>
          {isAscii ? unicodeToAscii(word.text, { onkar }) : word.text}
          {index < words.length - 1 ? separator : ''}
        </Text>
      ))}
    </Text>
  );
}

/** One line of Gurbani in Gurmukhi, Hindi or both, as chosen in Settings. */
export function GurbaniText({
  line,
  isHeading = false,
  isHighlighted = false,
  followsAlignment = false,
  matchedWords,
}: {
  line: string;
  isHeading?: boolean;
  /** Granth view: a soft kesri wash behind the line the user searched for. */
  isHighlighted?: boolean;
  /** Reading views: follow the alignment chosen in Aa. Lists and search results keep to the left. */
  followsAlignment?: boolean;
  /** Words to underline (indexes of the shown words), e.g. what a search matched. */
  matchedWords?: ReadonlySet<number>;
}) {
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
          asciiFamily={script === 'hindi' ? null : fonts.gurmukhi}
          isHeading={isHeading}
          isHighlighted={isHighlighted}
          followsAlignment={followsAlignment}
          matchedWords={matchedWords}
        />
      ))}
    </>
  );
}

/** Some stored translations begin with stray punctuation (": To take…"); drop it when showing them. */
export function cleanTranslation(text: string): string {
  return text.replace(/^[\s:;,.|]+/, '');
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
      <Text style={[styles.translationLabel, { textAlign: settings.textAlign }, { color: theme.textSecondary }]}>{TRANSLATION_LABELS[translationKey].split(' — ')[0]}</Text>
      <Text style={[{ fontSize: settings.translationSize, lineHeight: Math.round(settings.translationSize * 1.5) }, { textAlign: settings.textAlign }, translationStyle(translationKey, theme)]}>
        {cleanTranslation(text)}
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
    <View
      style={[styles.line, isHighlighted && [styles.searchedLine, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]]}>
      <GurbaniText line={line.gurmukhi} followsAlignment />
      {settings.showTransliteration && line.translit ? (
        <Text style={[styles.translit, { textAlign: settings.textAlign }, { color: theme.textSecondary, fontSize: settings.translationSize }]}>{line.translit}</Text>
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
        <GurbaniText key={l.id} line={l.gurmukhi} isHighlighted={l.id === highlightId} followsAlignment />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    gap: Spacing.one,
  },
  // the searched line: a soft kesri wash with a hairline kesri edge all round, like light on glass
  searchedLine: { marginHorizontal: Spacing.two, paddingHorizontal: Spacing.two, borderWidth: 1, borderRadius: Radius.medium },
  translit: { fontStyle: 'italic' },
  translation: { marginTop: Spacing.one },
  translationLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 1 },
  granth: { margin: Spacing.three, padding: Spacing.three, gap: Spacing.two, borderRadius: 4 },
});
