import { matchedWordIndexes } from '../highlight';

const LINE = 'ਰਸਨਾ ਜਪਤੀ ਤੂਹੀ ਤੂਹੀ ॥';
const base = { position: 'start', fuzzy: false } as const;

describe('matchedWordIndexes', () => {
  test('first letters from the start mark the first words', () => {
    expect([...matchedWordIndexes(LINE, { ...base, mode: 'first-letters', text: 'rj' })]).toEqual([0, 1]);
  });

  test('first letters typed in Gurmukhi or Hindi mark the same words', () => {
    expect([...matchedWordIndexes(LINE, { ...base, mode: 'first-letters', text: 'ਰਜਤਤ' })]).toEqual([0, 1, 2, 3]);
    expect([...matchedWordIndexes(LINE, { ...base, mode: 'first-letters', text: 'रजतत' })]).toEqual([0, 1, 2, 3]);
  });

  test('first letters anywhere mark the words where they occur', () => {
    expect([...matchedWordIndexes(LINE, { ...base, position: 'anywhere', mode: 'first-letters', text: 'jq' })]).toEqual([1, 2]);
  });

  test('vishraam marks and the ending ॥ do not shift the words', () => {
    const line = 'ਸੋ ਪੁਰਖੁ, ਨਿਰੰਜਨੁ; ਹਰਿ ॥੧॥';
    expect([...matchedWordIndexes(line, { ...base, position: 'anywhere', mode: 'first-letters', text: 'ਨਹ' })]).toEqual([2, 3]);
  });

  test('word search marks every word that starts with a typed word', () => {
    expect([...matchedWordIndexes(LINE, { ...base, mode: 'words', text: 'ਤੂ' })]).toEqual([2, 3]);
  });

  test('exact word search needs the whole word', () => {
    expect(matchedWordIndexes(LINE, { ...base, position: 'exact', mode: 'words', text: 'ਤੂ' }).size).toBe(0);
    expect([...matchedWordIndexes(LINE, { ...base, position: 'exact', mode: 'words', text: 'ਜਪਤੀ' })]).toEqual([1]);
  });

  test('fuzzy word search ignores vowel signs', () => {
    expect([...matchedWordIndexes(LINE, { ...base, fuzzy: true, mode: 'words', text: 'ਜਪਤਿ' })]).toEqual([1]);
  });

  test('ang search and empty text mark nothing', () => {
    expect(matchedWordIndexes(LINE, { ...base, mode: 'ang', text: '1' }).size).toBe(0);
    expect(matchedWordIndexes(LINE, { ...base, mode: 'first-letters', text: ' ' }).size).toBe(0);
  });
});
