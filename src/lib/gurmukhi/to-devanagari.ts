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
  'ੴ': 'ੴ', // ik oankar stays as it is (Hindi teekas write it so too); it is not ॐ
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
const NUKTA = '਼';
const VIRAMA_DEVANAGARI = '्';
const CONSONANT = /[\u0A15-\u0A39\u0A5C]/;
/** Signs stored between an addak and the letter it doubles belong before the addak: ਖ਼ੱੁਮ → ਖ਼ੁੱਮ. */
const ADDAK_BEFORE_SIGNS = /\u0A71([\u0A3E-\u0A4C\u0A70\u0A02]+)/g;

function shiftChar(ch: string): string {
  const special = SPECIAL[ch];
  if (special !== undefined) return special;
  const code = ch.codePointAt(0) ?? 0;
  if (code >= GURMUKHI_START && code <= GURMUKHI_END) {
    return String.fromCodePoint(code - BLOCK_OFFSET);
  }
  return ch;
}

/** The letter an addak doubles (with its nukta), or '' when no letter follows. */
function doubledLetter(chars: readonly string[], next: number): string {
  const letter = chars[next];
  if (letter === undefined || !CONSONANT.test(letter)) return '';
  const nukta = chars[next + 1] === NUKTA ? shiftChar(NUKTA) : '';
  return shiftChar(letter) + nukta + VIRAMA_DEVANAGARI;
}

export function toDevanagari(gurmukhi: string): string {
  if (!gurmukhi) return '';
  const nfc = gurmukhi.normalize('NFC').replace(ADDAK_BEFORE_SIGNS, '$1\u0A71');
  const joined = NUKTA_PAIRS.reduce((acc, [pattern, letter]) => acc.replace(pattern, letter), nfc);
  const chars = [...joined];
  // addak doubles the following letter: ਪੱਤ → पत्त; with nothing to double it is dropped
  return chars.map((ch, i) => (ch === ADDAK ? doubledLetter(chars, i + 1) : shiftChar(ch))).join('');
}
