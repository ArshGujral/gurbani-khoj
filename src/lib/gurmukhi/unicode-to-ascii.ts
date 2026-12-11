/**
 * Converts Unicode Gurmukhi into the legacy "GurbaniAkhar / AnmolLipi" ASCII encoding, so it can
 * be drawn with the classic Gurbani fonts (Amar Lipi, Gurbani Lipi, Raajaa, Gurbani Hindi …).
 * All of those fonts, the Hindi ones included, share this one encoding.
 *
 * The inverse of asciiToUnicode for every character asciiToUnicode produces.
 */

const SINGLE: Readonly<Record<string, string>> = {
  // vowel carriers
  'ੳ': 'a', 'ਅ': 'A', 'ੲ': 'e',
  // consonants
  'ਸ': 's', 'ਹ': 'h', 'ਕ': 'k', 'ਖ': 'K', 'ਗ': 'g', 'ਘ': 'G', 'ਙ': '|',
  'ਚ': 'c', 'ਛ': 'C', 'ਜ': 'j', 'ਝ': 'J', 'ਞ': '\\',
  'ਟ': 't', 'ਠ': 'T', 'ਡ': 'f', 'ਢ': 'F', 'ਣ': 'x',
  'ਤ': 'q', 'ਥ': 'Q', 'ਦ': 'd', 'ਧ': 'D', 'ਨ': 'n',
  'ਪ': 'p', 'ਫ': 'P', 'ਬ': 'b', 'ਭ': 'B', 'ਮ': 'm',
  'ਯ': 'X', 'ਰ': 'r', 'ਲ': 'l', 'ਵ': 'v', 'ੜ': 'V',
  // precomposed nukta letters (NFC normally splits these)
  'ਸ਼': 'S', 'ਖ਼': '^', 'ਗ਼': 'Z', 'ਜ਼': 'z', 'ਫ਼': '&', 'ਲ਼': 'L',
  // vowel signs
  'ਾ': 'w', 'ੀ': 'I', 'ੁ': 'u', 'ੂ': 'U', 'ੇ': 'y', 'ੈ': 'Y', 'ੋ': 'o', 'ੌ': 'O',
  // nasalisation, gemination, visarg, udaat, yakash
  'ੰ': 'M', 'ਂ': 'N', 'ੱ': '`', 'ਃ': 'Ú', 'ੑ': '@', 'ੵ': '´',
  // symbols
  'ੴ': '<>', '॥': ']', '।': '[',
  '੦': '0', '੧': '1', '੨': '2', '੩': '3', '੪': '4', '੫': '5', '੬': '6', '੭': '7', '੮': '8', '੯': '9',
};

/** Independent vowels, written in the font as carrier + sign. */
const INDEPENDENT_VOWELS: Readonly<Record<string, string>> = {
  'ਆ': 'Aw', 'ਐ': 'AY', 'ਔ': 'AO',
  'ਇ': 'ie', 'ਈ': 'eI', 'ਏ': 'ey',
  'ਉ': 'au', 'ਊ': 'aU', 'ਓ': 'E',
};

/** A base letter followed by nukta that the font draws as one glyph. */
const NUKTA_LETTERS: Readonly<Record<string, string>> = { 'ਸ': 'S', 'ਖ': '^', 'ਗ': 'Z', 'ਜ': 'z', 'ਫ': '&', 'ਲ': 'L' };

/** Subjoined (pairin) letters: virama + consonant. */
const PAIRIN: Readonly<Record<string, string>> = { 'ਹ': 'H', 'ਰ': 'R', 'ਵ': 'Í', 'ਯ': 'Î', 'ਚ': 'ç', 'ਟ': '†', 'ਤ': 'œ', 'ਨ': '˜' };

const NUKTA = '਼';
const VIRAMA = '੍';
const SIHARI = 'ਿ';

const isLetter = (ch: string | undefined): boolean => ch !== undefined && /[ਅ-ਹਖ਼-ਫ਼ੲੳ]/.test(ch);

/** Reads one consonant cluster starting at `start` (letter, nukta, pairin); returns its ASCII and end. */
function readCluster(chars: readonly string[], start: number): { ascii: string; end: number } {
  const base = chars[start];
  let i = start + 1;
  let ascii: string;
  if (chars[i] === NUKTA && NUKTA_LETTERS[base]) {
    ascii = NUKTA_LETTERS[base];
    i += 1;
  } else {
    ascii = INDEPENDENT_VOWELS[base] ?? SINGLE[base] ?? base;
    if (chars[i] === NUKTA) {
      ascii += 'æ';
      i += 1;
    }
  }
  while (chars[i] === VIRAMA && chars[i + 1] !== undefined) {
    const sub = chars[i + 1];
    ascii += PAIRIN[sub] ?? `${SINGLE[sub] ?? sub}`;
    i += 2;
  }
  // udaat and yakash belong to the cluster, so a following sihari still goes before it
  while (chars[i] === 'ੑ' || chars[i] === 'ੵ') {
    ascii += SINGLE[chars[i]];
    i += 1;
  }
  return { ascii, end: i };
}

export interface AsciiOptions {
  /** The characters that draw ੴ in the target font (see onkarCode); '<>' by default. */
  onkar?: string;
}

export function unicodeToAscii(unicode: string, options: AsciiOptions = {}): string {
  if (!unicode) return '';
  const onkar = options.onkar ?? SINGLE['ੴ'];
  const chars = [...unicode.normalize('NFC')];
  let out = '';
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];
    if (isLetter(ch)) {
      const cluster = readCluster(chars, i);
      // sihari is stored after the cluster but drawn (and typed) before it
      if (chars[cluster.end] === SIHARI) {
        out += `i${cluster.ascii}`;
        i = cluster.end + 1;
      } else {
        out += cluster.ascii;
        i = cluster.end;
      }
      continue;
    }
    if (ch === 'ੴ') out += onkar;
    else if (ch === SIHARI) out += 'i';
    else if (ch === NUKTA) out += 'æ';
    else out += SINGLE[ch] ?? ch;
    i += 1;
  }
  return out;
}
