/**
 * The built-in Gurmukhi / Hindi keyboard, laid out like Gurbani Searcher's: QWERTY keys that type
 * the classic ASCII font letters, drawn in Gurbani Lipi (Gurmukhi) or Gurbani Hindi (Devanagari).
 *
 * Built for accurate typing on a phone, like the system keyboard:
 * - every key's touch area fills its whole cell, so there are no dead gaps between keys (the visible
 *   key is drawn inside the cell with a margin), and the middle row's edge keys reach to the edge;
 * - keys type when the finger lifts, like the iPhone keyboard, so a key can be corrected by sliding off;
 * - the pressed key turns dark, delete repeats while held, and the page cannot zoom or select text.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { KEYBOARD_FONTS } from '@/constants/fonts';
import { glass } from '@/constants/glass';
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

const KEY_HEIGHT = 44;
/** Space between neighbouring keys' visible edges; it is still part of a key's touch area. */
const KEY_GAP = 3;
const DELETE_REPEAT_DELAY_MS = 420;
const DELETE_REPEAT_MS = 70;

/** On the website: no double-tap zoom, no text selection or grey tap flash while typing fast. */
const NO_ZOOM_OR_SELECT = (
  Platform.OS === 'web' ? { touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent' } : {}
) as ViewStyle;

interface KeyProps {
  label: string;
  onPress: () => void;
  /** Held down: for delete, which keeps deleting until the finger lifts. */
  onLongPress?: () => void;
  onRelease?: () => void;
  flex?: number;
  /** For the middle row's edge keys: the visible key keeps its size and sits toward the centre. */
  align?: 'start' | 'end';
  isDark?: boolean;
  isSelected?: boolean;
  children: ReactNode;
}

function Key({ label, onPress, onLongPress, onRelease, flex = 1, align, isDark = false, isSelected = false, children }: KeyProps) {
  const theme = useTheme();
  const visibleWidth: ViewStyle | null = align ? { width: `${(100 / flex).toFixed(2)}%` as `${number}%`, alignSelf: align === 'start' ? 'flex-start' : 'flex-end' } : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={DELETE_REPEAT_DELAY_MS}
      onPressOut={onRelease}
      style={[styles.cell, { flex }]}>
      {({ pressed }) => {
        const isInk = isDark || isSelected || pressed;
        return (
          <View style={[styles.key, visibleWidth, isInk ? { backgroundColor: theme.ink, borderColor: theme.ink, borderWidth: 1 } : glass(theme, true)]}>
            <Text style={[styles.keyContent, { color: isInk ? theme.onInk : theme.text }]}>{children}</Text>
          </View>
        );
      }}
    </Pressable>
  );
}

/** Delete key: one letter per tap; held down, it keeps deleting until the finger lifts. */
function useRepeatingDelete(onBackspace: () => void) {
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const latest = useRef(onBackspace);
  useEffect(() => {
    latest.current = onBackspace;
  }, [onBackspace]);

  const stop = () => {
    clearInterval(timer.current);
    timer.current = undefined;
  };
  const once = () => latest.current();
  const repeat = () => {
    stop();
    latest.current();
    timer.current = setInterval(() => latest.current(), DELETE_REPEAT_MS);
  };
  useEffect(() => stop, []);
  return { once, repeat, stop };
}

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
  const deleting = useRepeatingDelete(onBackspace);

  const press = (key: string) => {
    onKey(KEY_TEXT[key] ?? key);
    if (layer === 'shift') setLayer('letters');
  };

  const [row1, row2, row3] = LAYERS[layer];

  const letterKey = (key: string, index: number, row: readonly string[], isInset = false) => {
    const { text, fontFamily } = label(key);
    const isFirst = index === 0;
    const isLast = index === row.length - 1;
    // the middle row is shorter: its edge keys take the leftover width as touch area
    const edge = isInset && (isFirst || isLast) ? { flex: INSET_EDGE_FLEX, align: isFirst ? ('end' as const) : ('start' as const) } : {};
    return (
      <Key key={key} label={asciiToUnicode(KEY_TEXT[key] ?? key)} onPress={() => press(key)} {...edge}>
        <Text style={[styles.keyText, { fontFamily }]}>{text}</Text>
      </Key>
    );
  };

  return (
    <View style={[styles.board, glass(theme, false, true), { borderTopColor: theme.glassBorder }, NO_ZOOM_OR_SELECT]}>
      <View style={styles.row}>{row1.map((k, i) => letterKey(k, i, row1))}</View>
      <View style={styles.row}>{row2.map((k, i) => letterKey(k, i, row2, row2.length < row1.length))}</View>
      <View style={styles.row}>
        {layer === 'symbols' ? (
          <View style={[styles.cell, { flex: WIDE_FLEX }]} />
        ) : (
          <Key label="Shift" flex={WIDE_FLEX} isSelected={layer === 'shift'} onPress={() => setLayer(layer === 'shift' ? 'letters' : 'shift')}>
            <Text style={styles.actionText}>⇧</Text>
          </Key>
        )}
        {row3.map((k, i) => letterKey(k, i, row3))}
        <Key label="Delete" flex={WIDE_FLEX} onPress={deleting.once} onLongPress={deleting.repeat} onRelease={deleting.stop}>
          <Text style={styles.actionText}>⌫</Text>
        </Key>
      </View>
      <View style={styles.row}>
        <Key label="Numbers and symbols" flex={WIDE_FLEX} onPress={() => setLayer(layer === 'symbols' ? 'letters' : 'symbols')}>
          <Text style={styles.actionText}>{layer === 'symbols' ? 'ੳਅੲ' : '੧੨੩'}</Text>
        </Key>
        <Key label={language === 'hindi' ? 'Switch to Gurmukhi keyboard' : 'Switch to Hindi keyboard'} flex={WIDE_FLEX} onPress={onToggleLanguage}>
          <Text style={styles.actionText}>{language === 'hindi' ? 'ਪੰ' : 'हि'}</Text>
        </Key>
        <Key label="Space" flex={SPACE_FLEX} onPress={() => onKey(' ')}>
          <Text style={[styles.spaceText, { color: theme.textSecondary }]}>{language === 'hindi' ? 'हिंदी' : 'ਪੰਜਾਬੀ'}</Text>
        </Key>
        <Key label="Hide keyboard" flex={WIDE_FLEX} onPress={onHide}>
          <Text style={styles.actionText}>⌄</Text>
        </Key>
        <Key label="Search" flex={WIDE_FLEX} isDark onPress={onSubmit}>
          <Text style={styles.actionText}>⌕</Text>
        </Key>
      </View>
    </View>
  );
}

const WIDE_FLEX = 1.5;
const SPACE_FLEX = 3.5;
/** A 9-key row under a 10-key row: each edge key's cell is 1.5 keys wide, the visible key 1. */
const INSET_EDGE_FLEX = 1.5;

const styles = StyleSheet.create({
  board: { paddingHorizontal: 2, paddingTop: 4, paddingBottom: 4, borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row' },
  cell: { padding: KEY_GAP, minWidth: 0 },
  key: { height: KEY_HEIGHT, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  keyContent: { textAlign: 'center' },
  keyText: { fontSize: 24 },
  actionText: { fontSize: 18, fontWeight: '600' },
  spaceText: { fontSize: 14 },
});
