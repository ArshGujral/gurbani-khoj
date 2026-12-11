/** Faults found by scripts/audit-text.ts in the real data, each fixed for display. */
import { asciiToUnicode } from '../ascii-to-unicode';
import { onkarCode } from '../font-codes';
import { plainLine, toDisplayWords } from '../display';
import { toDevanagari } from '../to-devanagari';
import { unicodeToAscii } from '../unicode-to-ascii';

const gurmukhi = { hindiScript: false, larivaar: false };
const hindi = { hindiScript: true, larivaar: false };

describe('stray spaces in the source', () => {
  test('a matra split off its word is joined back, keeping the pause after the word', () => {
    // Dasam Granth source: "cMifk, w"
    const words = toDisplayWords('ਚੰਡ ਕੋਪ ਕਰਿ ਚੰਡਿਕ, ਾ ਏ ਆਯੁਧ', gurmukhi);
    expect(words.map((w) => w.text)).toEqual(['ਚੰਡ', 'ਕੋਪ', 'ਕਰਿ', 'ਚੰਡਿਕਾ', 'ਏ', 'ਆਯੁਧ']);
    expect(words[3].vishraam).toBe('short');
  });

  test('a tippi split off its word is joined back', () => {
    expect(plainLine('ਸੋ ਪਹੁ ੰਚੇ ਧੁਰ', gurmukhi)).toBe('ਸੋ ਪਹੁੰਚੇ ਧੁਰ');
  });

  test('a stray bindi at the start of a word is dropped', () => {
    expect(plainLine('ਬਾਦਸ਼ਾਹੀ ਂਚੀਸਤ ਕਾਂ', gurmukhi)).toBe('ਬਾਦਸ਼ਾਹੀ ਚੀਸਤ ਕਾਂ');
  });

  test('a lone visarg used as a separator shows as a colon', () => {
    expect(plainLine('ਪਉੜੀ ੧ ਃ ਮੂਲ ਮੰਗਲਾਚਰਣ', gurmukhi)).toBe('ਪਉੜੀ ੧ : ਮੂਲ ਮੰਗਲਾਚਰਣ');
  });

  test('a tippi or udaat stored before a pairin letter goes after it', () => {
    expect(plainLine('ਗੰ੍ਰਥ ਪੜੑ੍ਹੇ', gurmukhi)).toBe('ਗ੍ਰੰਥ ਪੜ੍ਹੑੇ');
    expect(plainLine('ਮੁ੍ਹਜ਼ੱਫ਼ਰ', gurmukhi)).toBe('ਮ੍ਹੁਜ਼ੱਫ਼ਰ');
  });

  test('an addak stored before its own matra goes after it (it drew on a dotted circle)', () => {
    expect(plainLine('ਖ਼ੱੁਮਾਰ', gurmukhi)).toBe('ਖ਼ੁੱਮਾਰ');
  });

  test('a matra typed twice is kept once (gutka: ਵਾਹਿਗੁਰੂੂ, ਦੋੋਹਿਰਾ)', () => {
    expect(plainLine('ਵਾਹਿਗੁਰੂੂ ਦੋੋਹਿਰਾ', gurmukhi)).toBe('ਵਾਹਿਗੁਰੂ ਦੋਹਿਰਾ');
  });

  test('a pairin letter typed twice is kept once', () => {
    expect(plainLine('ਗੰ੍ਰ੍ਰ੍ਰਥ', gurmukhi)).toBe('ਗ੍ਰੰਥ');
  });

  test('a matra repeated after a vowel letter that already has it is dropped', () => {
    expect(plainLine('ਮਾਊੂ ਪੀਊ ਛਲਾਏੇ ਆਾਲੀ ਐੈਸੇ', gurmukhi)).toBe('ਮਾਊ ਪੀਊ ਛਲਾਏ ਆਲੀ ਐਸੇ');
  });

  test('a matra after punctuation, with no letter to sit on, is dropped', () => {
    expect(plainLine('ਲਾਗੈ ॥ (੪੭)ੈ', gurmukhi)).toBe('ਲਾਗੈ ॥ (੪੭)');
  });

  test('a nukta stored after the sihari goes back on its letter', () => {
    expect(plainLine('ਕਿ਼ਬਲਹ', gurmukhi)).toBe('ਕ਼ਿਬਲਹ');
  });
});

describe('Hindi addak', () => {
  test.each([
    ['ਚੱਕ੍ਰ', 'चक्क्र'],
    ['ਕਹਿੱਜੈ', 'कहिज्जै'],
    // addak stored before the aunkar of its own letter still doubles the next letter
    ['ਖ਼ੱੁਮਾਰ', 'ख़ुम्मार'],
    // nothing to double: dropped, never left as a loose virama
    ['ਜੱਈਐ', 'जईऐ'],
    ['ਜਹੱ', 'जह'],
    // a doubled nukta letter keeps its nukta
    ['ਪੱਖ਼', 'पख़्ख़'],
  ])('%s → %s', (input, expected) => {
    expect(toDevanagari(input)).toBe(expected);
  });

  test('ik oankar stays ੴ (it is not Om)', () => {
    expect(toDevanagari('ੴ ਸਤਿ ਨਾਮੁ')).toBe('ੴ सति नामु');
  });

  test('a split line converts to whole Hindi words', () => {
    expect(plainLine('ਆਜ, ੁ ਜੁਗਨਿ', hindi)).toBe('आजु जुगनि');
  });
});

describe('ik oankar in the classic fonts', () => {
  test('each font gets the code that draws one whole ੴ', () => {
    expect(onkarCode('AmarLipi')).toBe('<');
    expect(onkarCode('GurbaniLipi')).toBe('<');
    expect(onkarCode('Raajaa')).toBe('<');
    expect(onkarCode('AnmolLipi')).toBe('<>');
    expect(onkarCode('Prabhki')).toBe('<>');
  });

  test('unicodeToAscii writes the code it is given', () => {
    expect(unicodeToAscii('ੴ ਸਤਿ', { onkar: '<' })).toBe('< siq');
    expect(unicodeToAscii('ੴ ਸਤਿ')).toBe('<> siq');
  });
});

describe('converting the Gurbani Searcher text', () => {
  test('Greek mu is tippi, as in the gutka files (Anμdu → ਅਨੰਦੁ)', () => {
    expect(asciiToUnicode('Anμdu swihb')).toBe('ਅਨੰਦੁ ਸਾਹਿਬ');
  });

  test.each([
    // bindi typed before bihari, with the font's spacing glyph between them
    ['kcˆØI', 'ਕਚੀਂ'],
    ['nNØIvW', 'ਨੀਂਵਾਂ'],
    ['nMU', 'ਨੂੰ'],
    ['gNuxI', 'ਗੁਂਣੀ'],
  ])('a bindi or tippi goes after the matra of its letter: %s → %s', (ascii, expected) => {
    expect(asciiToUnicode(ascii)).toBe(expected);
  });

  test('the display repairs the same order in text already stored', () => {
    expect(plainLine('ਕਚਂੀ ਨੰੂ', gurmukhi)).toBe('ਕਚੀਂ ਨੂੰ');
  });
});
