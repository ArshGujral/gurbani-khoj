import { devanagariToGurmukhi, normalizeFirstLetters, toGurmukhi } from '../query';

describe('toGurmukhi', () => {
  it('reads the ASCII font scheme typed on the built-in keyboard', () => {
    expect(toGurmukhi('rsnw')).toBe('ਰਸਨਾ');
  });

  it('reads Hindi typed on a phone keyboard', () => {
    expect(devanagariToGurmukhi('रसना जपती')).toBe('ਰਸਨਾ ਜਪਤੀ');
    expect(toGurmukhi('ॐ')).toBe('ੴ');
  });

  it('gives the same first letters for Gurmukhi, Hindi and ASCII input', () => {
    expect(normalizeFirstLetters('रजतत')).toBe(normalizeFirstLetters('ਰਜਤਤ'));
    expect(normalizeFirstLetters('rjqq')).toBe(normalizeFirstLetters('ਰਜਤਤ'));
  });
});
