/**
 * Converts Gurmukhi written in the legacy "GurbaniAkhar / AnmolLipi" ASCII font encoding
 * (e.g. `rsnw` → ਰਸਨਾ, `]` → ॥) into Unicode Gurmukhi.
 *
 * Characters that are not part of the font map (Latin text, Devanagari, punctuation, digits
 * inside non-Gurmukhi runs) are passed through unchanged, so mixed teeka text survives.
 */

const BASE_MAP: Readonly<Record<string, string>> = {
  // vowel carriers
  a: 'ੳ', A: 'ਅ', e: 'ੲ',
  // consonants
  s: 'ਸ', h: 'ਹ', k: 'ਕ', K: 'ਖ', g: 'ਗ', G: 'ਘ', '|': 'ਙ',
  c: 'ਚ', C: 'ਛ', j: 'ਜ', J: 'ਝ', '\\': 'ਞ',
  t: 'ਟ', T: 'ਠ', f: 'ਡ', F: 'ਢ', x: 'ਣ',
  q: 'ਤ', Q: 'ਥ', d: 'ਦ', D: 'ਧ', n: 'ਨ',
  p: 'ਪ', P: 'ਫ', b: 'ਬ', B: 'ਭ', m: 'ਮ',
  X: 'ਯ', r: 'ਰ', l: 'ਲ', v: 'ਵ', V: 'ੜ',
  // consonants with nukta
  S: 'ਸ਼', '^': 'ਖ਼', Z: 'ਗ਼', z: 'ਜ਼', '&': 'ਫ਼', L: 'ਲ਼',
  // vowel signs
  w: 'ਾ', I: 'ੀ', u: 'ੁ', 'ü': 'ੁ', U: 'ੂ', '¨': 'ੂ', y: 'ੇ', Y: 'ੈ', o: 'ੋ', O: 'ੌ',
  W: 'ਾਂ',
  // nasalisation, gemination, visarg, nukta, udaat, yakash
  // tippi: 'µ' (micro sign) in the Granth files, 'μ' (Greek mu) in the gutka files
  M: 'ੰ', 'µ': 'ੰ', 'μ': 'ੰ', N: 'ਂ', 'ˆ': 'ਂ', '`': 'ੱ', '~': 'ੱ', '¤': 'ੱ',
  'Ú': 'ਃ', 'æ': '਼', '@': 'ੑ', '´': 'ੵ', 'Ï': 'ੵ',
  // subjoined (pairin) letters
  H: '੍ਹ', R: '੍ਰ', '®': '੍ਰ', 'Í': '੍ਵ', 'Î': '੍ਯ', 'ç': '੍ਚ', '†': '੍ਟ', 'œ': '੍ਤ', '˜': '੍ਨ',
  // the same two keys saved as their Latin-1 control codes in the Punjabi translation
  '\u0086': '੍ਟ', '\u009C': '੍ਤ',
  // ligatures and symbols
  E: 'ਓ', 'ƒ': 'ਨੂੰ', '<': 'ੴ', '>': '', '¡': 'ੴ',
  ']': '॥', '[': '।',
  // digits
  '0': '੦', '1': '੧', '2': '੨', '3': '੩', '4': '੪',
  '5': '੫', '6': '੬', '7': '੭', '8': '੮', '9': '੯',
  // layout-only glyphs and separators ('Ç' breaks a line; inside a word it is a slip, see teeka.ts)
  'Ø': '', '⁠': '', '﻿': '', 'Ç': '\n',
};

/** Precomposed independent vowels that Unicode prefers over carrier + sign sequences. */
const COMPOSITIONS: readonly (readonly [string, string])[] = [
  ['ਅਾ', 'ਆ'], ['ਅੈ', 'ਐ'], ['ਅੌ', 'ਔ'],
  ['ੲਿ', 'ਇ'], ['ੲੀ', 'ਈ'], ['ੲੇ', 'ਏ'],
  ['ੳੁ', 'ਉ'], ['ੳੂ', 'ਊ'], ['ੳੋ', 'ਓ'],
];

const SIHARI_ASCII = 'i';
const SIHARI = 'ਿ';

/** Marks that attach to the consonant before a following sihari is placed. */
const CLUSTER_MARKS = new Set(['਼', '੍', 'ੑ', 'ੵ']);

const GURMUKHI_CONSONANT = /[ਕ-ਹਖ਼-ਫ਼ਅੲੳ]/;

function isClusterContinuation(text: string, index: number): boolean {
  const ch = text[index];
  if (ch === undefined) return false;
  if (CLUSTER_MARKS.has(ch)) return true;
  // the consonant right after a virama belongs to the same cluster
  return index > 0 && text[index - 1] === '੍' && GURMUKHI_CONSONANT.test(ch);
}

/** Maps every ASCII-font character to its Unicode form, keeping sihari as a placeholder. */
function mapCharacters(ascii: string): string {
  let out = '';
  for (const ch of ascii) {
    if (ch === SIHARI_ASCII) out += SIHARI_ASCII;
    else out += BASE_MAP[ch] ?? ch;
  }
  return out;
}

/**
 * Sihari is typed before its consonant in the font but stored after the whole consonant
 * cluster (consonant + nukta + subjoined letters) in Unicode.
 */
function reorderSihari(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch !== SIHARI_ASCII) {
      out += ch;
      i += 1;
      continue;
    }
    const next = text[i + 1];
    if (next === undefined || !GURMUKHI_CONSONANT.test(next)) {
      out += SIHARI; // stray sihari: keep it where it is
      i += 1;
      continue;
    }
    let end = i + 2;
    while (end < text.length && isClusterContinuation(text, end)) end += 1;
    out += text.slice(i + 1, end) + SIHARI;
    i = end;
  }
  return out;
}

/** When aunkar and hora share a letter, the reference texts store hora first. */
const MARK_ORDER: readonly (readonly [string, string])[] = [['ੁੋ', 'ੋੁ']];

/** The font types bindi/tippi before a matra (kcˆI); Unicode stores the matra first (ਕਚੀਂ). */
const NASAL_BEFORE_MATRA = /([\u0A02\u0A70]+)([\u0A3E-\u0A4C]+)/g;
/** Likewise a tippi or bindi typed before yakash or udaat (mDMÏq → ਮਧੵੰਤ). */
const NASAL_BEFORE_MARK = /([\u0A02\u0A70]+)([\u0A75\u0A51]+)/g;

function compose(text: string): string {
  const ordered = text.replace(NASAL_BEFORE_MARK, '$2$1').replace(NASAL_BEFORE_MATRA, '$2$1');
  return [...MARK_ORDER, ...COMPOSITIONS].reduce((acc, [from, to]) => acc.split(from).join(to), ordered);
}

export function asciiToUnicode(ascii: string): string {
  if (!ascii) return '';
  return compose(reorderSihari(mapCharacters(ascii)));
}

/** True when the text contains Unicode Gurmukhi letters (so it is not ASCII-font input). */
export function containsUnicodeGurmukhi(text: string): boolean {
  return /[਀-੿]/.test(text);
}
