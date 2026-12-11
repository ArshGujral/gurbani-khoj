/**
 * The built-in Gurmukhi / Hindi keyboard, laid out like Gurbani Searcher's: QWERTY keys that type
 * the classic ASCII font letters, drawn in Gurbani Lipi (Gurmukhi) or Gurbani Hindi (Devanagari).
 *
 * Built for accurate typing on a phone, like the system keyboard:
 * - every key's touch area fills its whole cell, so there are no dead gaps between keys (the visible
 *   key is drawn inside the cell with a margin), and the middle row's edge keys reach to the edge;
 * - keys type when the finger lifts, like the iPhone keyboard, so a key can be corrected by sliding off;
 * - the pressed key turns to bright glass, delete repeats while held, and the page cannot zoom or select text;
 * - Ang search gets a plain number pad instead of the symbol board.
 *
 * The number/symbol board and its ALT board follow Gurbani Searcher's own layouts, and holding a letter
 * shows that letter's extra characters (its long-press alternates) in a strip above the keys.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { KEYBOARD_FONTS } from '@/constants/fonts';
import { glass, selectedGlass } from '@/constants/glass';
import { GurbaniFonts } from '@/constants/theme';
import { ActionIcon } from '@/components/tile-icon';
import { useLoadedFont } from '@/hooks/use-font';
import { useTheme } from '@/hooks/use-theme';
import { asciiToUnicode } from '@/lib/gurmukhi/ascii-to-unicode';
import { toDevanagari } from '@/lib/gurmukhi/to-devanagari';
import type { KeyboardLanguage } from '@/lib/settings';

type Layer = 'letters' | 'shift' | 'symbols' | 'alt';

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
    ['@', '#', '$', '%', '&', '*', '-', '+', '(', ')'],
    ['!', '"', "'", ':', ';', '/', '?'],
  ],
  alt: [
    ['~', '`', '|', '•', '√', 'π', '÷', '×', '{', '}'],
    ['£', '¢', '₹', '°', '^', '_', '=', '[', ']'],
    ['™', '®', '©', '¶', '\\', '<', '>'],
  ],
};

/** What holding a letter offers, as in Gurbani Searcher (digits, the shifted letter and font extras). */
const ALTERNATES: Readonly<Record<string, string>> = {
  q: '1Q~', w: '2W`', e: '3EÔ|', r: '4R§ÉÊ', t: '5TÄœ»ÈËÕŒ', y: '6Y', u: '7Uü¨', i: '8Iìíé', o: '9Oœø', p: '0P&,',
  a: 'Aåæ℀Å', s: 'S§ßÆ', d: 'DÎù…', f: 'F‡ë℉', g: 'GöÖℽ', h: 'H∼″⋀＆∣', j: 'J', k: 'K^', l: 'L',
  z: 'Z÷', x: 'X', c: 'Cç℅–—ÀÃàêÌ℃', v: 'VÚ', b: 'B™‹', n: 'N', m: 'Mµ?*',
};

function alternatesOf(key: string): string[] {
  return [...(ALTERNATES[key.toLowerCase()] ?? '')].filter((c) => c !== key);
}

/** Spoken names for keys whose glyph has no Unicode letter. */
const KEY_NAMES: Readonly<Record<string, string>> = { '>': 'Khanda' };

/** Keys that type more than their own character (none at present: '<' is ੴ and '>' the Khanda). */
const KEY_TEXT: Readonly<Record<string, string>> = {};

const KEY_HEIGHT = 44;
/** Space between neighbouring keys' visible edges; it is still part of a key's touch area. */
const KEY_GAP = 3;
const DELETE_REPEAT_DELAY_MS = 420;
const DELETE_REPEAT_MS = 70;
const ICON_SIZE = 22;
const SEARCH_ICON_SIZE = 26;

/** A vowel sign or other combining mark, which needs a base to be seen: drawn on a dotted circle. */
const COMBINING_MARK = /^\p{M}+$/u;
const DOTTED_CIRCLE = '\u25CC';

/** Labels of the layer keys, in the keyboard's own script. */
const LAYER_LABELS: Readonly<Record<KeyboardLanguage, { numbers: string; letters: string; other: string }>> = {
  gurmukhi: { numbers: '੧੨੩', letters: 'ੳਅੲ', other: 'हि' },
  hindi: { numbers: '१२३', letters: 'अआइ', other: 'ਪੰ' },
};

const NUMBER_ROWS: readonly (readonly string[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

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
          <View style={[styles.key, visibleWidth, isInk ? selectedGlass(theme) : glass(theme, true)]}>
            {typeof children === 'string' || isText(children) ? (
              <Text style={[styles.keyContent, { color: isInk ? theme.onInk : theme.text }]}>{children}</Text>
            ) : (
              children
            )}
          </View>
        );
      }}
    </Pressable>
  );
}

function isText(node: ReactNode): boolean {
  return typeof node === 'object' && node !== null && 'type' in node && node.type === Text;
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

/** The Unicode letter a key types, in the keyboard's script (also its spoken name). */
function keyLetter(key: string, language: KeyboardLanguage): string {
  const unicode = asciiToUnicode(KEY_TEXT[key] ?? key);
  if (!unicode.trim()) return KEY_NAMES[key] ?? key;
  return language === 'hindi' ? toDevanagari(unicode) : unicode;
}

/**
 * What a key shows: the font glyph, or the Unicode letter while the font is still loading. Vowel signs
 * are always drawn in Unicode on a dotted circle (◌ੁ), so a lone mark is easy to tell apart.
 */
function useKeyLabel(language: KeyboardLanguage): (key: string) => { text: string; fontFamily: string } {
  const font = useLoadedFont(KEYBOARD_FONTS[language]);
  const unicodeFamily = language === 'hindi' ? GurbaniFonts.devanagari : GurbaniFonts.gurmukhi;
  return (key) => {
    const letter = keyLetter(key, language);
    if (COMBINING_MARK.test(letter)) return { text: `${DOTTED_CIRCLE}${letter}`, fontFamily: unicodeFamily };
    if (font) return { text: KEY_TEXT[key] ?? key, fontFamily: font };
    return { text: letter, fontFamily: unicodeFamily };
  };
}

/** Ang search: a large number pad, 1–9 then hide, 0, delete and search. */
function NumberPad({ onKey, deleting, onSubmit, onHide }: { onKey: (text: string) => void; deleting: ReturnType<typeof useRepeatingDelete>; onSubmit: () => void; onHide: () => void }) {
  const theme = useTheme();
  const digit = (d: string) => (
    <Key key={d} label={d} onPress={() => onKey(d)}>
      <Text style={styles.digitText}>{d}</Text>
    </Key>
  );
  return (
    <View style={[styles.board, glass(theme, false, true), { borderTopColor: theme.glassBorder }, NO_ZOOM_OR_SELECT]}>
      {NUMBER_ROWS.map((row) => (
        <View key={row.join('')} style={styles.row}>
          {row.map(digit)}
        </View>
      ))}
      <View style={styles.row}>
        <Key label="Hide keyboard" onPress={onHide}>
          <ActionIcon name="hide" size={ICON_SIZE} />
        </Key>
        {digit('0')}
        <Key label="Delete" onPress={deleting.once} onLongPress={deleting.repeat} onRelease={deleting.stop}>
          <ActionIcon name="delete" size={ICON_SIZE} />
        </Key>
        <Key label="Search" isDark onPress={onSubmit}>
          <ActionIcon name="search" size={SEARCH_ICON_SIZE} color={theme.onInk} />
        </Key>
      </View>
    </View>
  );
}

export function GurbaniKeyboard({ language, isNumeric = false, onKey, onBackspace, onSubmit, onToggleLanguage, onHide }: Props) {
  const theme = useTheme();
  const [layer, setLayer] = useState<Layer>('letters');
  // the letter being held, whose extra characters show in a strip above the keys
  const [heldKey, setHeldKey] = useState<string | null>(null);
  const label = useKeyLabel(language);
  const deleting = useRepeatingDelete(onBackspace);
  const layerLabels = LAYER_LABELS[language];

  const press = (key: string) => {
    onKey(KEY_TEXT[key] ?? key);
    setHeldKey(null);
    if (layer === 'shift') setLayer('letters');
  };
  const switchLayer = (next: Layer) => {
    setHeldKey(null);
    setLayer(next);
  };
  const isLetters = layer === 'letters' || layer === 'shift';
  const isSymbols = layer === 'symbols' || layer === 'alt';
  const alternates = heldKey ? alternatesOf(heldKey) : [];

  if (isNumeric) return <NumberPad onKey={onKey} deleting={deleting} onSubmit={onSubmit} onHide={onHide} />;

  const [row1, row2, row3] = LAYERS[layer];

  const letterKey = (key: string, index: number, row: readonly string[], isInset = false) => {
    const canHold = isLetters && alternatesOf(key).length > 0;
    const { text, fontFamily } = label(key);
    const isFirst = index === 0;
    const isLast = index === row.length - 1;
    // the middle row is shorter: its edge keys take the leftover width as touch area
    const edge = isInset && (isFirst || isLast) ? { flex: INSET_EDGE_FLEX, align: isFirst ? ('end' as const) : ('start' as const) } : {};
    return (
      <Key key={key} label={keyLetter(key, language)} onPress={() => press(key)} onLongPress={canHold ? () => setHeldKey(key) : undefined} isSelected={heldKey === key} {...edge}>
        <Text style={[styles.keyText, { fontFamily }]}>{text}</Text>
      </Key>
    );
  };

  return (
    <View style={[styles.board, glass(theme, false, true), { borderTopColor: theme.glassBorder }, NO_ZOOM_OR_SELECT]}>
      {alternates.length > 0 ? (
        <View style={styles.row} accessibilityLabel={`More characters for ${keyLetter(heldKey ?? '', language)}`}>
          {alternates.map((k, i) => letterKey(k, i, alternates))}
          {alternates.length < 10 ? <View style={{ flex: 10 - alternates.length }} /> : null}
        </View>
      ) : null}
      <View style={styles.row}>{row1.map((k, i) => letterKey(k, i, row1))}</View>
      <View style={styles.row}>{row2.map((k, i) => letterKey(k, i, row2, row2.length < row1.length))}</View>
      <View style={styles.row}>
        {isSymbols ? (
          <Key label="More symbols (ALT)" flex={WIDE_FLEX} isSelected={layer === 'alt'} onPress={() => switchLayer(layer === 'alt' ? 'symbols' : 'alt')}>
            <Text style={[styles.altText, { color: layer === 'alt' ? theme.onInk : theme.text }]}>ALT</Text>
          </Key>
        ) : (
          <Key label="Shift" flex={WIDE_FLEX} isSelected={layer === 'shift'} onPress={() => switchLayer(layer === 'shift' ? 'letters' : 'shift')}>
            <ActionIcon name="shift" size={ICON_SIZE} color={layer === 'shift' ? theme.onInk : theme.text} />
          </Key>
        )}
        {row3.map((k, i) => letterKey(k, i, row3))}
        <Key label="Delete" flex={WIDE_FLEX} onPress={deleting.once} onLongPress={deleting.repeat} onRelease={deleting.stop}>
          <ActionIcon name="delete" size={ICON_SIZE} />
        </Key>
      </View>
      <View style={styles.row}>
        <Key label={isSymbols ? 'Letters' : 'Numbers and symbols'} flex={WIDE_FLEX} onPress={() => switchLayer(isSymbols ? 'letters' : 'symbols')}>
          <Text style={[styles.actionText, { fontFamily: language === 'hindi' ? GurbaniFonts.devanagari : GurbaniFonts.gurmukhi }]}>
            {isSymbols ? layerLabels.letters : layerLabels.numbers}
          </Text>
        </Key>
        <Key label={language === 'hindi' ? 'Switch to Gurmukhi keyboard' : 'Switch to Hindi keyboard'} flex={WIDE_FLEX} onPress={onToggleLanguage}>
          <Text style={styles.actionText}>{layerLabels.other}</Text>
        </Key>
        <Key label="Space" flex={SPACE_FLEX} onPress={() => onKey(' ')}>
          <Text style={[styles.spaceText, { color: theme.textSecondary }]}>{language === 'hindi' ? 'हिंदी' : 'ਪੰਜਾਬੀ'}</Text>
        </Key>
        <Key label="Hide keyboard" flex={WIDE_FLEX} onPress={onHide}>
          <ActionIcon name="hide" size={ICON_SIZE} />
        </Key>
        <Key label="Search" flex={WIDE_FLEX} isDark onPress={onSubmit}>
          <ActionIcon name="search" size={SEARCH_ICON_SIZE} color={theme.onInk} />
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
  altText: { fontSize: 14, fontWeight: '700' },
  spaceText: { fontSize: 14 },
  digitText: { fontSize: 24, fontWeight: '500' },
});
