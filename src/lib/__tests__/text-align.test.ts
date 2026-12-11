import { DEFAULT_SETTINGS, parseSettings } from '../settings';

describe('reading alignment setting', () => {
  test('is centred by default, like a gutka', () => {
    expect(DEFAULT_SETTINGS.textAlign).toBe('center');
    expect(parseSettings({}).textAlign).toBe('center');
  });

  test('keeps a stored left or right alignment', () => {
    expect(parseSettings({ textAlign: 'left' }).textAlign).toBe('left');
    expect(parseSettings({ textAlign: 'right' }).textAlign).toBe('right');
  });

  test('falls back to centred for anything else', () => {
    expect(parseSettings({ textAlign: 'justify' }).textAlign).toBe('center');
    expect(parseSettings({ textAlign: 3 }).textAlign).toBe('center');
  });
});
