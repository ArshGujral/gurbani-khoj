/**
 * Renders Unicode Gurmukhi in Devanagari (Hindi script), letter for letter.
 *
 * The two Unicode blocks are laid out in parallel (Gurmukhi U+0A00 ↔ Devanagari U+0900), so
 * most characters shift by 0x100. The exceptions are Gurmukhi-only signs handled below.
 */

const GURMUKHI_START = 0x0a00;
const GURMUKHI_END = 0x0a7f;
const BLOCK_OFFSET = 0x100;

const SPECIAL: Readonly<Record<string, string>> = {
  'ੰ': 'ं', // tippi → anusvara
  'ੱ': '', // addak handled by doubling the next consonant
  'ੳ': 'उ', // ura carrier (only reached when not precomposed)
  'ੲ': 'इ', // iri carrier
  'ੴ': 'ॐ', // ik oankar
  'ੵ': '्य', // yakash
  'ੑ': '', // udaat has no Devanagari equivalent
  'ੜ': 'ड़', // ੜ → ड़
  'ਸ਼': 'श', // ਸ਼ → श
  'ਲ਼': 'ळ', // ਲ਼ → ळ
};

/** NFC splits nukta letters apart; rejoin the two that have a distinct Devanagari letter. */
const NUKTA_PAIRS: readonly (readonly [RegExp, string])[] = [
  [/ਸ਼/g, 'ਸ਼'],
  [/ਲ਼/g, 'ਲ਼'],
];

const ADDAK = 'ੱ';
const VIRAMA_DEVANAGARI = '्';

function shiftChar(ch: string): string {
  const special = SPECIAL[ch];
  if (special !== undefined) return special;
  const code = ch.codePointAt(0) ?? 0;
  if (code >= GURMUKHI_START && code <= GURMUKHI_END) {
    return String.fromCodePoint(code - BLOCK_OFFSET);
  }
  return ch;
}

export function toDevanagari(gurmukhi: string): string {
  if (!gurmukhi) return '';
  const joined = NUKTA_PAIRS.reduce((acc, [pattern, letter]) => acc.replace(pattern, letter), gurmukhi.normalize('NFC'));
  const chars = [...joined];
  let out = '';
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === ADDAK) {
      const next = chars[i + 1];
      // addak doubles the following consonant: ਪੱਤ → पत्त
      if (next !== undefined) out += shiftChar(next) + VIRAMA_DEVANAGARI;
      continue;
    }
    out += shiftChar(ch);
  }
  return out;
}
