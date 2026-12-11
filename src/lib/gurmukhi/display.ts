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

function vishraamOf(token: string): Vishraam {
  if (/[;.]$/.test(token)) return 'long';
  if (/,$/.test(token)) return 'short';
  return 'none';
}

/** Splits a line into words, moving vishraam punctuation into the `vishraam` field. */
export function toDisplayWords(line: string, options: DisplayOptions): DisplayWord[] {
  const words = line
    .split(/\s+/)
    .filter(Boolean)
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
