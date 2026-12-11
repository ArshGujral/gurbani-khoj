import { asciiToUnicode } from '../../gurmukhi/ascii-to-unicode';
import { plainLine } from '../../gurmukhi/display';
import { cleanEnglish, cleanTranslit } from '../clean-english';
import { cleanHindiTeeka } from '../teeka-hindi';
import { buildTeekaVocabulary, cleanPunjabiTeeka, LITERAL_END, LITERAL_START, teekaToUnicode } from '../teeka-punjabi';

const vocabulary = buildTeekaVocabulary(
  ['The real nature of the human soul, substance and property. Not produced by beating, as sound.'],
  ['hY dw dI ny ho jo so'],
);
const shown = (ascii: string) => teekaToUnicode(cleanPunjabiTeeka(ascii, vocabulary));

describe('Punjabi teeka cleaning', () => {
  test('keeps English typed in the font code as English', () => {
    expect(shown('qqu = {तत्व = The real nature of the human soul}')).toBe('ਤਤੁ = {तत्व = The real nature of the human soul}');
    expect(shown('Anhd = {अनाहत = Not produced by beating (as sound)}')).toBe(
      'ਅਨਹਦ = {अनाहत = Not produced by beating (as sound)}',
    );
  });

  test('reads a long bracketed word in English spelling as English', () => {
    expect(shown('vwk-AMS (Phrase) bxw')).toBe('ਵਾਕ-ਅੰਸ਼ (Phrase) ਬਣਾ');
  });

  test('leaves Gurmukhi words that look like English alone', () => {
    expect(shown('hY jo so')).toBe('ਹੈ ਜੋ ਸੋ');
    expect(shown('es qrHW')).toBe('ਇਸ ਤਰ੍ਹਾਂ');
  });

  test('stores Gurmukhi in the font code and only literal text between markers', () => {
    const stored = cleanPunjabiTeeka('Anhd = {The soul}', vocabulary);
    expect(stored.startsWith('Anhd')).toBe(true);
    expect(stored).toContain(`${LITERAL_START}{The${LITERAL_END}`);
  });

  test('puts signs typed after a comma back on their letter', () => {
    expect(shown('h,Y')).toBe('ਹੈ,');
    expect(shown('ky-yy')).toBe('ਕੇ-');
  });

  test('moves an addak typed after its letter', () => {
    expect(shown('auc`w')).toBe('ਉੱਚਾ');
  });

  test('keeps one vowel sign per letter', () => {
    expect(asciiToUnicode('dIi')).toBe('ਦੀਿ');
    expect(shown('dIi')).toBe('ਦੀ');
    expect(shown('ndIwN')).toBe('ਨਦੀਆਂ');
    expect(shown('sou')).toBe('ਸੋੁ');
  });

  test('turns a visarg typed on Sanskrit into the Devanagari visarg', () => {
    expect(shown('{पुनÚ}')).toBe('{पुनः}');
  });

  test('keeps matras named in grammar notes', () => {
    expect(shown('(i) Aqy ‘u’')).toBe('(ਿ) ਅਤੇ ‘ੁ’');
  });

  test('reads pairin ਟ and ਤ saved as control codes', () => {
    expect(shown('idRis\u0086I')).toBe('ਦ੍ਰਿਸ਼੍ਟੀ'.replace('ਸ਼', 'ਸ'));
  });

  test('puts a yakash typed after the matra on its letter', () => {
    expect(shown('kInyÏ')).toBe('ਕੀਨੵੇ');
  });

  test('treats an "@@" kosh example as empty', () => {
    expect(cleanPunjabiTeeka('@@', vocabulary)).toBe('');
  });

  test('puts a space after a danda run into the next word', () => {
    expect(shown('hY[ieh')).toBe('ਹੈ। ਇਹ');
  });
});

describe('Hindi teeka cleaning', () => {
  test.each([
    ['मेिथ्या', 'मिथ्या'],
    ['मँुह', 'मुँह'],
    ['श्रंृगार', 'श्रृंगार'],
    ['हरि्आउ', 'हरिआउ'],
    ['ध्ंनि', 'धंनि'],
    ['अॅटल', 'अट्टल'],
    ['आॅखें', 'आँखें'],
    ['औैर', 'और'],
    ['गं्रथ', 'ग्रंथ'],
    ['आखी़र', 'आख़ीर'],
  ])('%s → %s', (typed, meant) => {
    expect(cleanHindiTeeka(typed)).toBe(meant);
  });

  test('keeps the Gurbani spellings that draw correctly', () => {
    expect(cleanHindiTeeka('होईअै')).toBe('होईअै');
  });

  test('turns Latin I into the danda and o into zero', () => {
    expect(cleanHindiTeeka('वह रहेI १o')).toBe('वह रहे। १०');
  });

  test('fixes spacing around the danda', () => {
    expect(cleanHindiTeeka('है  ।  । फिर।इस')).toBe('है। फिर। इस');
  });
});

describe('English and transliteration cleaning', () => {
  test('removes soft hyphens and commas typed inside words', () => {
    expect(cleanEnglish('phi­losophies of m,illions')).toBe('philosophies of millions');
  });

  test('adds the space a comma lost and removes one before it', () => {
    expect(cleanEnglish('looking,when He is found ,')).toBe('looking, when He is found,');
  });

  test('clears a Hindi line pasted into the English translation', () => {
    expect(cleanEnglish('अकाल-पुरख की रजा')).toBeNull();
  });

  test('reads the font keys left in the transliteration', () => {
    expect(cleanTranslit('Ha¤ka Satar¨ (੧੨)  ||')).toBe('Hakka Sataroo (12) ||');
  });
});

describe('Gurbani sign order', () => {
  test('puts a tippi after yakash', () => {
    expect(asciiToUnicode('mDMÏq')).toBe('ਮਧੵੰਤ');
    expect(plainLine('ਮਧੰੵਤ', { hindiScript: false, larivaar: false })).toBe('ਮਧੵੰਤ');
  });
});
