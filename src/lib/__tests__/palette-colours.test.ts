import { Palettes } from '../../constants/palettes';
import { colourDistance, contrast } from '../contrast';
import { DEFAULT_SETTINGS, parseSettings } from '../settings';

const AA = 4.5;
/** Far enough apart to tell two scripts apart at a glance. */
const MIN_DISTANCE = 60;

describe.each(Object.entries(Palettes))('%s palette', (_name, p) => {
  test('Gurmukhi, Hindi and English text colours all differ', () => {
    expect(colourDistance(p.gurbani, p.hindi)).toBeGreaterThan(MIN_DISTANCE);
    expect(colourDistance(p.gurbani, p.translationEnglish)).toBeGreaterThan(MIN_DISTANCE);
    expect(colourDistance(p.hindi, p.translationEnglish)).toBeGreaterThan(MIN_DISTANCE);
  });

  test.each(['gurbani', 'hindi', 'translationEnglish', 'translationPunjabi', 'textSecondary', 'accentText'] as const)(
    '%s is readable on the page and on glass',
    (key) => {
      expect(contrast(p[key], p.background)).toBeGreaterThanOrEqual(AA);
      expect(contrast(p[key], p.glass, p.background)).toBeGreaterThanOrEqual(AA);
    },
  );

  test('text on selected glass is readable', () => {
    expect(contrast(p.onInk, p.ink, p.background)).toBeGreaterThanOrEqual(AA);
  });
});

describe('Gurbani colours are fixed', () => {
  test('old colour choices in storage are ignored', () => {
    const s = parseSettings({ gurmukhiColor: '#E07BA8', hindiColor: '#FFFFFF' }) as unknown as Record<string, unknown>;
    expect(s.gurmukhiColor).toBeUndefined();
    expect(s.hindiColor).toBeUndefined();
  });

  test('the Hindi size is still clamped', () => {
    expect(parseSettings({ hindiSize: 400 }).hindiSize).toBe(48);
    expect(parseSettings({ hindiSize: 3 }).hindiSize).toBe(12);
    expect(parseSettings({}).hindiSize).toBe(DEFAULT_SETTINGS.hindiSize);
  });
});
