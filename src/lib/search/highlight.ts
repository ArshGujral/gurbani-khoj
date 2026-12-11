/**
 * Which words of a result line matched the search, so the results list can show why a line came up.
 * Word indexes follow `toDisplayWords`, the words drawn on screen.
 */
import { toDisplayWords } from '../gurmukhi/display';
import { firstLetters, skeleton, stripVishraam } from '../gurmukhi/normalize';
import { normalizeFirstLetters, toGurmukhi, type MatchPosition, type SearchMode } from './query';

export interface HighlightRequest {
  mode: SearchMode;
  text: string;
  position: MatchPosition;
  fuzzy: boolean;
}

const NONE: ReadonlySet<number> = new Set();

function displayWords(line: string): string[] {
  return toDisplayWords(line, { hindiScript: false, larivaar: false }).map((w) => w.text);
}

function firstLetterMatches(words: readonly string[], text: string, position: MatchPosition): ReadonlySet<number> {
  const letters = normalizeFirstLetters(text);
  if (!letters) return NONE;
  // one entry per word that has a first letter (numbers and ॥ have none)
  const lettered = words.map((word, index) => ({ index, letter: firstLetters(word) })).filter((w) => w.letter.length > 0);
  const joined = lettered.map((w) => w.letter[0]).join('');
  let at = -1;
  if (position === 'exact') at = joined === letters ? 0 : -1;
  else if (position === 'start') at = joined.startsWith(letters) ? 0 : -1;
  else at = joined.indexOf(letters);
  if (at < 0) return NONE;
  return new Set(lettered.slice(at, at + letters.length).map((w) => w.index));
}

function wordMatches(words: readonly string[], text: string, position: MatchPosition, fuzzy: boolean): ReadonlySet<number> {
  const form = (s: string) => (fuzzy ? skeleton(s) : stripVishraam(s));
  const tokens = form(toGurmukhi(text)).split(' ').filter(Boolean);
  if (tokens.length === 0) return NONE;
  const isMatch = (word: string, token: string) => {
    if (position === 'exact') return word === token;
    if (position === 'start') return word.startsWith(token);
    return word.includes(token);
  };
  const matched = new Set<number>();
  words.forEach((word, index) => {
    const shown = form(word);
    if (shown && tokens.some((token) => isMatch(shown, token))) matched.add(index);
  });
  return matched;
}

/** Indexes of the shown words that the search matched; empty for ang search or nothing typed. */
export function matchedWordIndexes(line: string, req: HighlightRequest): ReadonlySet<number> {
  if (!req.text.trim()) return NONE;
  const words = displayWords(line);
  if (req.mode === 'first-letters') return firstLetterMatches(words, req.text, req.position);
  if (req.mode === 'words') return wordMatches(words, req.text, req.position, req.fuzzy);
  return NONE;
}
