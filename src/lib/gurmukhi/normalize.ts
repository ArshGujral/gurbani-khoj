/**
 * Text normalisation helpers for Unicode Gurmukhi: vishraam stripping, search skeletons and
 * first-letter extraction.
 */

const VISHRAAM = /[.,;]/g;
const ZERO_WIDTH = /[​-‍⁠﻿]/g;

/** Removes vishraam (pause) marks and collapses whitespace. */
export function stripVishraam(text: string): string {
  return text.replace(VISHRAAM, '').replace(/\s+/g, ' ').trim();
}

/** Canonical form used only to compare two renderings of the same line. */
export function normalizeForCompare(text: string): string {
  return stripVishraam(text.replace(ZERO_WIDTH, '')).normalize('NFC');
}

/** Independent vowels folded to their carrier letter, so ਆ/ਇ/ਉ… behave like ਅ/ੲ/ੳ. */
const VOWEL_TO_CARRIER: Readonly<Record<string, string>> = {
  'ਆ': 'ਅ', 'ਐ': 'ਅ', 'ਔ': 'ਅ',
  'ਇ': 'ੲ', 'ਈ': 'ੲ', 'ਏ': 'ੲ',
  'ਉ': 'ੳ', 'ਊ': 'ੳ', 'ਓ': 'ੳ',
};

/** Nukta letters folded to their base letter (ਸ਼ → ਸ …). */
const NUKTA_TO_BASE: Readonly<Record<string, string>> = {
  'ਸ਼': 'ਸ', 'ਖ਼': 'ਖ', 'ਗ਼': 'ਗ', 'ਜ਼': 'ਜ', 'ਫ਼': 'ਫ', 'ਲ਼': 'ਲ',
};

/** Vowel signs, nasal marks, addak, nukta, visarg, udaat and yakash. */
const MARKS = /[ਁ-ਃ਼ਾ-ੌੑੰੱੵ]/g;

/** Drops a virama together with the subjoined letter it introduces (pairin). */
const PAIRIN = /੍[਀-੿]/g;

function foldLetters(text: string): string {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    out += VOWEL_TO_CARRIER[ch] ?? NUKTA_TO_BASE[ch] ?? ch;
  }
  return out;
}

/**
 * Letter skeleton of a word or line: only base consonants and vowel carriers remain.
 * Two spellings that differ only in matras, nasalisation or addak share a skeleton,
 * which makes word search tolerant of the commonest spelling mistakes.
 */
export function skeleton(text: string): string {
  return foldLetters(stripVishraam(text).replace(ZERO_WIDTH, ''))
    .replace(PAIRIN, '')
    .replace(MARKS, '')
    .replace(/[^਀-੿\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** First letter of every word, e.g. "ਰਸਨਾ ਜਪਤੀ ਤੂਹੀ" → "ਰਜਤ". */
export function firstLetters(text: string): string {
  return skeleton(text)
    .split(' ')
    .filter((word) => word.length > 0 && !/^[੦-੯]+$/.test(word))
    .map((word) => word[0])
    .join('');
}
