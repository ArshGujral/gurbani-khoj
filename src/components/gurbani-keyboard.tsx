/**
 * The built-in Gurmukhi / Hindi keyboard, laid out like Gurbani Searcher's: QWERTY keys that type
 * the classic ASCII font letters, drawn in Gurbani Lipi (Gurmukhi) or Gurbani Hindi (Devanagari).
 *
 * Built for accurate typing on a phone, like the system keyboard:
 * - every key's touch area fills its whole cell, so there are no dead gaps between keys (the visible
 *   key is drawn inside the cell with a margin), and the middle row's edge keys reach to the edge;
 * - keys type when the finger lifts, like the iPhone keyboard, so a key can be corrected by sliding off;
 * - the touched key lights up at once and, for a letter, shows itself magnified above the finger;
 * - delete repeats while held, and the page cannot zoom, scroll or select text from the keyboard;
 * - on the website the board tracks the fingers itself (keyboard-touch.tsx): nearest-key picking,
 *   no dropped letters when typing fast with two thumbs, and palm or stray touches ignored;
 * - Ang search gets a plain number pad instead of the symbol board.
 *
 * The number/symbol board and its ALT board follow Gurbani Searcher's own layouts, and holding a letter
 * shows that letter's extra characters (its long-press alternates) in a strip above the keys.
 */
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import { KEYBOARD_FONTS } from '@/constants/fonts';
import { glass, selectedGlass, softShadow } from '@/constants/glass';
import { GurbaniFonts } from '@/constants/theme';
import { KeyTouchProvider, useBoardTouch, useKeyTouch, useRegisterKey, type KeyActions, type KeyPreview } from '@/components/keyboard-touch';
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

/** On the website: no zoom, scrolling, text selection or grey tap flash from touches on the keyboard. */
const NO_ZOOM_OR_SELECT = (
  Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent' } : {}
) as ViewStyle;

/** The magnified letter above a touched key. */
const BUBBLE_HEIGHT = 58;
const BUBBLE_MIN_WIDTH = 48;
const BUBBLE_SCALE = 1.45;

interface KeyProps extends KeyActions {
  /** Unique on the board; how the board's touch handling finds the key. */
  id: string;
  label: string;
  flex?: number;
  /** For the middle row's edge keys: the visible key keeps its size and sits toward the centre. */
  align?: 'start' | 'end';
  isDark?: boolean;
  isSelected?: boolean;
  children: ReactNode;
}

function Key({ id, label, onPress, onLongPress, onRelease, preview, flex = 1, align, isDark = false, isSelected = false, children }: KeyProps) {
  const theme = useTheme();
  const touch = useKeyTouch();
  useRegisterKey(id, { onPress, onLongPress, onRelease, preview });
  const visibleWidth: ViewStyle | null = align ? { width: `${(100 / flex).toFixed(2)}%` as `${number}%`, alignSelf: align === 'start' ? 'flex-start' : 'flex-end' } : null;
  const face = (pressed: boolean) => {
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
  };

  if (touch) {
    // website: the board handles touches; a click only comes from a screen reader or a mouse-less device
    const webProps = {
      dataSet: { kbkey: id },
      onClick: () => {
        if (!touch.isEchoOfTouch()) onPress();
      },
    } as unknown as ViewProps;
    return (
      <View {...webProps} role="button" aria-label={label} style={[styles.cell, { flex }]}>
        {face(touch.pressed.has(id))}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={DELETE_REPEAT_DELAY_MS}
      onPressOut={onRelease}
      style={[styles.cell, { flex }]}>
      {({ pressed }) => face(pressed)}
    </Pressable>
  );
}

/** The touched letter, magnified above the finger so it can be seen before it is typed. */
function KeyBubble({ preview }: { preview: KeyPreview }) {
  const theme = useTheme();
  const width = Math.max(preview.width * BUBBLE_SCALE, BUBBLE_MIN_WIDTH);
  return (
    <View
      pointerEvents="none"
      style={[
        styles.bubble,
        glass(theme, true),
        softShadow,
        { backgroundColor: theme.background, width, left: preview.left + (preview.width - width) / 2, top: preview.top - BUBBLE_HEIGHT - 4 },
      ]}>
      <Text style={[styles.bubbleText, { fontFamily: preview.fontFamily, color: theme.text }]}>{preview.text}</Text>
    </View>
  );
}

/** The keyboard's glass board; on the website it also tracks the fingers for all its keys. */
function Board({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { api, preview } = useBoardTouch(ref, DELETE_REPEAT_DELAY_MS);
  return (
    <KeyTouchProvider value={Platform.OS === 'web' ? api : null}>
      <View ref={ref} style={[styles.board, glass(theme, false, true), { borderTopColor: theme.glassBorder }, NO_ZOOM_OR_SELECT]}>
        {children}
        {preview ? <KeyBubble preview={preview} /> : null}
      </View>
    </KeyTouchProvider>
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
    <Key key={d} id={`digit-${d}`} label={d} onPress={() => onKey(d)}>
      <Text style={styles.digitText}>{d}</Text>
    </Key>
  );
  return (
    <Board>
      {NUMBER_ROWS.map((row) => (
        <View key={row.join('')} style={styles.row}>
          {row.map(digit)}
        </View>
      ))}
      <View style={styles.row}>
        <Key id="hide" label="Hide keyboard" onPress={onHide}>
          <ActionIcon name="hide" size={ICON_SIZE} />
        </Key>
        {digit('0')}
        <Key id="delete" label="Delete" onPress={deleting.once} onLongPress={deleting.repeat} onRelease={deleting.stop}>
          <ActionIcon name="delete" size={ICON_SIZE} />
        </Key>
        <Key id="search" label="Search" isDark onPress={onSubmit}>
          <ActionIcon name="search" size={SEARCH_ICON_SIZE} color={theme.onInk} />
        </Key>
      </View>
    </Board>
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

  const letterKey = (key: string, index: number, row: readonly string[], isInset = false, idPrefix = 'key') => {
    const canHold = isLetters && alternatesOf(key).length > 0;
    const { text, fontFamily } = label(key);
    const isFirst = index === 0;
    const isLast = index === row.length - 1;
    // the middle row is shorter: its edge keys take the leftover width as touch area
    const edge = isInset && (isFirst || isLast) ? { flex: INSET_EDGE_FLEX, align: isFirst ? ('end' as const) : ('start' as const) } : {};
    return (
      <Key
        key={key}
        id={`${idPrefix}-${key}`}
        label={keyLetter(key, language)}
        preview={{ text, fontFamily }}
        onPress={() => press(key)}
        onLongPress={canHold ? () => setHeldKey(key) : undefined}
        isSelected={heldKey === key}
        {...edge}>
        <Text style={[styles.keyText, { fontFamily }]}>{text}</Text>
      </Key>
    );
  };

  return (
    <Board>
      {alternates.length > 0 ? (
        <View style={styles.row} accessibilityLabel={`More characters for ${keyLetter(heldKey ?? '', language)}`}>
          {alternates.map((k, i) => letterKey(k, i, alternates, false, 'extra'))}
          {alternates.length < 10 ? <View style={{ flex: 10 - alternates.length }} /> : null}
        </View>
      ) : null}
      <View style={styles.row}>{row1.map((k, i) => letterKey(k, i, row1))}</View>
      <View style={styles.row}>{row2.map((k, i) => letterKey(k, i, row2, row2.length < row1.length))}</View>
      <View style={styles.row}>
        {isSymbols ? (
          <Key id="alt" label="More symbols (ALT)" flex={WIDE_FLEX} isSelected={layer === 'alt'} onPress={() => switchLayer(layer === 'alt' ? 'symbols' : 'alt')}>
            <Text style={[styles.altText, { color: layer === 'alt' ? theme.onInk : theme.text }]}>ALT</Text>
          </Key>
        ) : (
          <Key id="shift" label="Shift" flex={WIDE_FLEX} isSelected={layer === 'shift'} onPress={() => switchLayer(layer === 'shift' ? 'letters' : 'shift')}>
            <ActionIcon name="shift" size={ICON_SIZE} color={layer === 'shift' ? theme.onInk : theme.text} />
          </Key>
        )}
        {row3.map((k, i) => letterKey(k, i, row3))}
        <Key id="delete" label="Delete" flex={WIDE_FLEX} onPress={deleting.once} onLongPress={deleting.repeat} onRelease={deleting.stop}>
          <ActionIcon name="delete" size={ICON_SIZE} />
        </Key>
      </View>
      <View style={styles.row}>
        <Key id="layer" label={isSymbols ? 'Letters' : 'Numbers and symbols'} flex={WIDE_FLEX} onPress={() => switchLayer(isSymbols ? 'letters' : 'symbols')}>
          <Text style={[styles.actionText, { fontFamily: language === 'hindi' ? GurbaniFonts.devanagari : GurbaniFonts.gurmukhi }]}>
            {isSymbols ? layerLabels.letters : layerLabels.numbers}
          </Text>
        </Key>
        <Key id="language" label={language === 'hindi' ? 'Switch to Gurmukhi keyboard' : 'Switch to Hindi keyboard'} flex={WIDE_FLEX} onPress={onToggleLanguage}>
          <Text style={styles.actionText}>{layerLabels.other}</Text>
        </Key>
        <Key id="space" label="Space" flex={SPACE_FLEX} onPress={() => onKey(' ')}>
          <Text style={[styles.spaceText, { color: theme.textSecondary }]}>{language === 'hindi' ? 'हिंदी' : 'ਪੰਜਾਬੀ'}</Text>
        </Key>
        <Key id="hide" label="Hide keyboard" flex={WIDE_FLEX} onPress={onHide}>
          <ActionIcon name="hide" size={ICON_SIZE} />
        </Key>
        <Key id="search" label="Search" flex={WIDE_FLEX} isDark onPress={onSubmit}>
          <ActionIcon name="search" size={SEARCH_ICON_SIZE} color={theme.onInk} />
        </Key>
      </View>
    </Board>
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
  bubble: { position: 'absolute', height: BUBBLE_HEIGHT, borderRadius: 12, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  bubbleText: { fontSize: 34 },
});
