/** Turns a stored Gurbani line into the words shown on screen, following the reading settings. */
import { toDevanagari } from './to-devanagari';

/** A pause after the word: `long` for ';' (or '.'), `short` for ','. */
export type Vishraam = 'none' | 'short' | 'long';

export interface DisplayWord {
  text: string;
  vishraam: Vishraam;
}

export interface DisplayOptions {
  hindiScript: boolean;
  larivaar: boolean;
}

const VISHRAAM_MARKS = /[.,;]/g;
const TRAILING_VISHRAAM = /[.,;]+$/;
/** A token that starts with a sign belongs to the word before it (the source has stray spaces). */
const STARTS_WITH_SIGN = /^[\u0A3E-\u0A4D\u0A70\u0A71\u0A01\u0A3C\u0A51\u0A75]/;
const LONE_VISARG = 'ਃ';
const BINDI = 'ਂ';
/** A nukta stored after a vowel sign goes back on its letter: ਕਿ਼ → ਕ਼ਿ. */
const NUKTA_AFTER_SIGN = /([\u0A3E-\u0A4C]+)\u0A3C/g;
/** Signs stored before a pairin letter go after it (a virama never follows a sign): ਗੰ੍ਰਥ → ਗ੍ਰੰਥ. */
const SIGNS_BEFORE_PAIRIN = /([\u0A3E-\u0A4C\u0A70\u0A02\u0A51\u0A71]+)((?:\u0A4D[\u0A15-\u0A39])+)/g;
/** Yakash typed after the vowel sign belongs on the letter, once: ਕੀਨੇੵ → ਕੀਨੵੇ. */
const YAKASH_AFTER_SIGN = /([\u0A3E-\u0A4C]+)\u0A75+/g;
/** A tippi, bindi or addak stored before yakash or udaat goes after it: ਮਧੰੵਤ → ਮਧੵੰਤ. */
const NASAL_BEFORE_MARK = /([\u0A70\u0A02\u0A71]+)([\u0A75\u0A51]+)/g;
/** An addak goes after the matra of its own letter (ਖ਼ੱੁਮ → ਖ਼ੁੱਮ), else it draws on a dotted circle. */
const ADDAK_BEFORE_SIGNS = /\u0A71([\u0A3E-\u0A4C\u0A70\u0A02]+)/g;
/** A bindi or tippi stored before the matra of its letter goes after it: ਕਚਂੀ → ਕਚੀਂ. */
const NASAL_BEFORE_MATRA = /([\u0A02\u0A70]+)([\u0A3E-\u0A4C]+)/g;
/** The same sign typed twice: ਵਾਹਿਗੁਰੂੂ → ਵਾਹਿਗੁਰੂ. */
const REPEATED_SIGN = /([\u0A3E-\u0A4C\u0A70\u0A71\u0A02])\1+/g;
/** The same pairin letter typed twice: ਗ੍ਰ੍ਰਥ → ਗ੍ਰਥ. */
const REPEATED_PAIRIN = /(\u0A4D[\u0A15-\u0A39])\1+/g;
/** A vowel letter followed by the sign it already contains: ਏੇ → ਏ, ਊੂ → ਊ. */
const VOWEL_WITH_OWN_SIGN = /(\u0A06(?=\u0A3E)|\u0A07(?=\u0A3F)|\u0A08(?=\u0A40)|\u0A09(?=\u0A41)|\u0A0A(?=\u0A42)|\u0A0F(?=\u0A47)|\u0A10(?=\u0A48)|\u0A13(?=\u0A4B)|\u0A14(?=\u0A4C))[\u0A3E-\u0A4C]/g;
/** A sign after punctuation has no letter to sit on: "(੪੭)ੈ" → "(੪੭)". */
const SIGN_AFTER_NON_LETTER = /(^|[^\u0A00-\u0A7F])[\u0A3E-\u0A4D\u0A70\u0A71\u0A01\u0A02\u0A3C\u0A51\u0A75]+/g;

/** Puts the signs of one word in the order that draws correctly. */
export function repairWord(word: string): string {
  return word
    .replace(NUKTA_AFTER_SIGN, '\u0A3C$1')
    .replace(SIGNS_BEFORE_PAIRIN, '$2$1')
    .replace(/\u0A75{2,}/g, '\u0A75')
    .replace(YAKASH_AFTER_SIGN, '\u0A75$1')
    .replace(NASAL_BEFORE_MARK, '$2$1')
    .replace(ADDAK_BEFORE_SIGNS, '$1\u0A71')
    .replace(NASAL_BEFORE_MATRA, '$2$1')
    .replace(REPEATED_PAIRIN, '$1')
    .replace(REPEATED_SIGN, '$1')
    .replace(VOWEL_WITH_OWN_SIGN, '$1')
    .replace(SIGN_AFTER_NON_LETTER, '$1');
}

/**
 * Repairs slips in the source text that would otherwise draw a matra on a dotted circle, or in the
 * wrong place: a sign split off its word ("ਚੰਡਿਕ, ਾ" → "ਚੰਡਿਕਾ,"), a stray bindi at the start of a
 * word, a lone visarg used as a separator (shown as ':'), and signs stored out of order (repairWord).
 * Only the order of signs changes, or an exact duplicate goes; no letter is ever changed.
 */
export function repairTokens(tokens: readonly string[]): string[] {
  const joined = tokens.reduce<string[]>((out, token) => {
    if (token === LONE_VISARG) return [...out, ':'];
    if (token.startsWith(BINDI)) return token.length > 1 ? [...out, token.slice(1)] : out;
    if (!STARTS_WITH_SIGN.test(token)) return [...out, token];
    const previous = out.at(-1);
    if (previous === undefined) return out;
    const pause = previous.match(TRAILING_VISHRAAM)?.[0] ?? '';
    return [...out.slice(0, -1), previous.slice(0, previous.length - pause.length) + token + pause];
  }, []);
  return joined.map(repairWord).filter(Boolean);
}

function vishraamOf(token: string): Vishraam {
  if (/[;.]$/.test(token)) return 'long';
  if (/,$/.test(token)) return 'short';
  return 'none';
}

/** Splits a line into words, moving vishraam punctuation into the `vishraam` field. */
export function toDisplayWords(line: string, options: DisplayOptions): DisplayWord[] {
  const words = repairTokens(line.split(/\s+/).filter(Boolean))
    .map((token) => {
      const bare = token.replace(VISHRAAM_MARKS, '');
      return { text: options.hindiScript ? toDevanagari(bare) : bare, vishraam: vishraamOf(token) };
    })
    .filter((word) => word.text !== '');
  return words;
}

/** The separator placed between words: none in larivaar (continuous) mode. */
export function wordSeparator(options: DisplayOptions): string {
  return options.larivaar ? '' : ' ';
}

/** Plain text of a line for copying or sharing. */
export function plainLine(line: string, options: DisplayOptions): string {
  return toDisplayWords(line, options)
    .map((w) => w.text)
    .join(wordSeparator(options));
}
