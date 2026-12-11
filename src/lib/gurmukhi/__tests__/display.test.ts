import { plainLine, toDisplayWords } from '../display';

const gurmukhi = { hindiScript: false, larivaar: false };

describe('toDisplayWords', () => {
  test('moves vishraam marks into the word they follow', () => {
    expect(toDisplayWords('ਗਾਵੈ ਕੋ, ਵੇਖੈ ਹਾਦਰਾ; ਹਦੂਰਿ ॥', gurmukhi)).toEqual([
      { text: 'ਗਾਵੈ', vishraam: 'none' },
      { text: 'ਕੋ', vishraam: 'short' },
      { text: 'ਵੇਖੈ', vishraam: 'none' },
      { text: 'ਹਾਦਰਾ', vishraam: 'long' },
      { text: 'ਹਦੂਰਿ', vishraam: 'none' },
      { text: '॥', vishraam: 'none' },
    ]);
  });

  test('drops tokens that were only punctuation', () => {
    expect(toDisplayWords('ਕੋ , ਹੈ', gurmukhi).map((w) => w.text)).toEqual(['ਕੋ', 'ਹੈ']);
  });

  test('renders Hindi script when asked', () => {
    expect(toDisplayWords('ਕੋ,', { ...gurmukhi, hindiScript: true })).toEqual([{ text: 'को', vishraam: 'short' }]);
  });
});

describe('plainLine', () => {
  test('joins words with spaces, or without in larivaar', () => {
    expect(plainLine('ਗਾਵੈ ਕੋ, ਵੇਖੈ', gurmukhi)).toBe('ਗਾਵੈ ਕੋ ਵੇਖੈ');
    expect(plainLine('ਗਾਵੈ ਕੋ, ਵੇਖੈ', { ...gurmukhi, larivaar: true })).toBe('ਗਾਵੈਕੋਵੇਖੈ');
  });
});
