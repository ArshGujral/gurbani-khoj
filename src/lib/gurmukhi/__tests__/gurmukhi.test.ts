import { asciiToUnicode, containsUnicodeGurmukhi } from '../ascii-to-unicode';
import { firstLetters, normalizeForCompare, skeleton, stripVishraam } from '../normalize';
import { toDevanagari } from '../to-devanagari';

describe('asciiToUnicode', () => {
  test.each([
    ['rsnw', 'ਰਸਨਾ'],
    ['<> siq nwmu', 'ੴ ਸਤਿ ਨਾਮੁ'],
    ['AMimRqu', 'ਅੰਮ੍ਰਿਤੁ'],
    ['BWfw Bwau', 'ਭਾਂਡਾ ਭਾਉ'],
    ['Dwxk rUip rhw, krqwr ]1]', 'ਧਾਣਕ ਰੂਪਿ ਰਹਾ, ਕਰਤਾਰ ॥੧॥'],
    ['suM\\I dyh', 'ਸੁੰਞੀ ਦੇਹ'],
    ['swm@Y', 'ਸਾਮੑੈ'],
    ['lK⁠´x', 'ਲਖੵਣ'],
    ['Asçrj', 'ਅਸ੍ਚਰਜ'],
    ['mÚ 1', 'ਮਃ ੧'],
    ['ieku', 'ਇਕੁ'],
    ['eyko', 'ਏਕੋ'],
    ['Awpy', 'ਆਪੇ'],
    ['au`cw', 'ਉੱਚਾ'],
  ])('converts %s', (ascii, expected) => {
    expect(normalizeForCompare(asciiToUnicode(ascii))).toBe(normalizeForCompare(expected));
  });

  test('puts hora before aunkar when both are on one letter', () => {
    expect(asciiToUnicode('lu`oBwnu')).not.toContain('ੁੋ');
  });

  test('leaves embedded Devanagari and Latin untouched', () => {
    expect(asciiToUnicode('purKu = {पुरि}')).toBe('ਪੁਰਖੁ = {पुरि}');
  });

  test('returns empty string for empty input', () => {
    expect(asciiToUnicode('')).toBe('');
  });

  test('detects unicode gurmukhi', () => {
    expect(containsUnicodeGurmukhi('ਰਸਨਾ')).toBe(true);
    expect(containsUnicodeGurmukhi('rsnw')).toBe(false);
  });
});

describe('normalize', () => {
  test('strips vishraam marks', () => {
    expect(stripVishraam('ਹਉ ਆਇਆ; ਸਾਮ੍ਹੈ. ਤਿਹੰਡੀਆ ॥')).toBe('ਹਉ ਆਇਆ ਸਾਮ੍ਹੈ ਤਿਹੰਡੀਆ ॥');
  });

  test('skeleton ignores matras, nasals and addak', () => {
    expect(skeleton('ਉੱਚਾ')).toBe(skeleton('ਉਚਾ'));
    expect(skeleton('ਸੰਤ')).toBe(skeleton('ਸਤ'));
    expect(skeleton('ਨਾਮੁ')).toBe('ਨਮ');
  });

  test('extracts first letters of each word', () => {
    expect(firstLetters('ਰਸਨਾ ਜਪਤੀ ਤੂਹੀ ਤੂਹੀ ॥')).toBe('ਰਜਤਤ');
    expect(firstLetters('ਆਪੇ ਇਕੁ ਉਚਾ')).toBe('ਅੲੳ');
  });

  test('skips verse numbers in first letters', () => {
    expect(firstLetters('ਕਰਤਾਰ ॥੧॥')).toBe('ਕ');
  });
});

describe('toDevanagari', () => {
  test.each([
    ['ਰਸਨਾ', 'रसना'],
    ['ਸਤਿ ਨਾਮੁ', 'सति नामु'],
    ['ਸੰਤ', 'संत'],
    ['ਪੱਤ', 'पत्त'],
    ['ੴ', 'ॐ'],
    ['ਸ਼ਬਦ', 'शबद'],
    ['ਪ੍ਰਭ', 'प्रभ'],
    ['॥੧॥', '॥१॥'],
  ])('renders %s', (gurmukhi, expected) => {
    expect(toDevanagari(gurmukhi)).toBe(expected);
  });
});
