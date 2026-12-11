/**
 * The built-in Gurmukhi / Hindi keyboard, laid out like Gurbani Searcher's: QWERTY keys that type
 * the classic ASCII font letters, drawn in Gurbani Lipi (Gurmukhi) or Gurbani Hindi (Devanagari).
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KEYBOARD_FONTS } from '@/constants/fonts';
import { GurbaniFonts } from '@/constants/theme';
import { useLoadedFont } from '@/hooks/use-font';
import { useTheme } from '@/hooks/use-theme';
import { asciiToUnicode } from '@/lib/gurmukhi/ascii-to-unicode';
import { toDevanagari } from '@/lib/gurmukhi/to-devanagari';
import type { KeyboardLanguage } from '@/lib/settings';

type Layer = 'letters' | 'shift' | 'symbols';

const LAYERS: Readonly<Record<Layer, readonly (readonly string[])[]>> = {
  letters: [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  ],
  shift: [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
  ],
  symbols: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['`', '~', '|', '\\', '^', '&', '@', '[', ']'],
    ['<', 'Ú', 'Í', 'Î', 'ç', 'œ', '´'],
  ],
};

/** Keys whose ASCII glyph only makes sense with a neighbour ('<' draws ੴ together with '>'). */
const KEY_TEXT: Readonly<Record<string, string>> = { '<': '<>' };

interface Props {
  language: KeyboardLanguage;
  /** Start on the number layer (Ang search). */
  isNumeric?: boolean;
  onKey: (text: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  onToggleLanguage: () => void;
  onHide: () => void;
}

/** What a key shows: the font glyph, or the Unicode letter while the font is still loading. */
function useKeyLabel(language: KeyboardLanguage): (key: string) => { text: string; fontFamily: string } {
  const font = useLoadedFont(KEYBOARD_FONTS[language]);
  return (key) => {
    if (font) return { text: KEY_TEXT[key] ?? key, fontFamily: font };
    const unicode = asciiToUnicode(KEY_TEXT[key] ?? key);
    return language === 'hindi'
      ? { text: toDevanagari(unicode), fontFamily: GurbaniFonts.devanagari }
      : { text: unicode, fontFamily: GurbaniFonts.gurmukhi };
  };
}

export function GurbaniKeyboard({ language, isNumeric = false, onKey, onBackspace, onSubmit, onToggleLanguage, onHide }: Props) {
  const theme = useTheme();
  const [layer, setLayer] = useState<Layer>(isNumeric ? 'symbols' : 'letters');
  const label = useKeyLabel(language);
  const keyStyle = [styles.key, { backgroundColor: theme.backgroundSelected }];
  const actionStyle = [styles.key, { backgroundColor: theme.backgroundElement }];
  const actionText = [styles.actionText, { color: theme.text }];

  const press = (key: string) => {
    onKey(KEY_TEXT[key] ?? key);
    if (layer === 'shift') setLayer('letters');
  };

  const [row1, row2, row3] = LAYERS[layer];

  const letterKey = (key: string) => {
    const { text, fontFamily } = label(key);
    return (
      <Pressable key={key} accessibilityRole="button" accessibilityLabel={asciiToUnicode(KEY_TEXT[key] ?? key)} onPress={() => press(key)} style={({ pressed }) => [keyStyle, pressed && { backgroundColor: theme.accentSoft }]}>
        <Text style={[styles.keyText, { color: theme.text, fontFamily }]}>{text}</Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.board, { backgroundColor: theme.background, borderTopColor: theme.border }]}>
      <View style={styles.row}>{row1.map(letterKey)}</View>
      <View style={[styles.row, styles.rowInset]}>{row2.map(letterKey)}</View>
      <View style={styles.row}>
        {layer === 'symbols' ? (
          <View style={[actionStyle, styles.wide]} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Shift"
            onPress={() => setLayer(layer === 'shift' ? 'letters' : 'shift')}
            style={[actionStyle, styles.wide, layer === 'shift' && { backgroundColor: theme.accent }]}>
            <Text style={[actionText, layer === 'shift' && { color: theme.onAccent }]}>⇧</Text>
          </Pressable>
        )}
        {row3.map(letterKey)}
        <Pressable accessibilityRole="button" accessibilityLabel="Delete" onPress={onBackspace} style={[actionStyle, styles.wide]}>
          <Text style={actionText}>⌫</Text>
        </Pressable>
      </View>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="Numbers and symbols" onPress={() => setLayer(layer === 'symbols' ? 'letters' : 'symbols')} style={[actionStyle, styles.wide]}>
          <Text style={actionText}>{layer === 'symbols' ? 'ੳਅੲ' : '?੧੨੩'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={language === 'hindi' ? 'Switch to Gurmukhi keyboard' : 'Switch to Hindi keyboard'} onPress={onToggleLanguage} style={[actionStyle, styles.wide]}>
          <Text style={actionText}>{language === 'hindi' ? 'हि' : 'ਪੰ'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Space" onPress={() => onKey(' ')} style={[keyStyle, styles.space]}>
          <Text style={[styles.spaceText, { color: theme.textSecondary }]}>{language === 'hindi' ? 'हिंदी' : 'ਪੰਜਾਬੀ'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Hide keyboard" onPress={onHide} style={[actionStyle, styles.wide]}>
          <Text style={actionText}>⌄</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Search" onPress={onSubmit} style={[styles.key, styles.wide, { backgroundColor: theme.accent }]}>
          <Text style={[actionText, { color: theme.onAccent }]}>⌕</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { paddingHorizontal: 3, paddingTop: 6, paddingBottom: 4, gap: 6, borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', gap: 4 },
  rowInset: { paddingHorizontal: '5%' },
  key: { flex: 1, height: 46, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  wide: { flex: 1.5 },
  space: { flex: 4 },
  keyText: { fontSize: 24 },
  actionText: { fontSize: 18, fontWeight: '600' },
  spaceText: { fontSize: 13 },
});
