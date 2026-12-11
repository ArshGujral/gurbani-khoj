import { DEFAULT_SETTINGS, parseSettings, TEXT_COLOURS, THEME_COLOUR } from '../settings';

describe('Hindi size and Gurbani colours', () => {
  test('default to the theme colours and a Hindi size of their own', () => {
    const s = parseSettings({});
    expect(s.gurmukhiColor).toBe(THEME_COLOUR);
    expect(s.hindiColor).toBe(THEME_COLOUR);
    expect(s.hindiSize).toBe(DEFAULT_SETTINGS.hindiSize);
  });

  test('keep a colour from the list, separately for each script', () => {
    const [first, second] = TEXT_COLOURS;
    const s = parseSettings({ gurmukhiColor: first.value, hindiColor: second.value });
    expect(s.gurmukhiColor).toBe(first.value);
    expect(s.hindiColor).toBe(second.value);
  });

  test('reject colours not on the list and clamp the Hindi size', () => {
    const s = parseSettings({ hindiColor: 'url(javascript:x)', gurmukhiColor: 42, hindiSize: 400 });
    expect(s.hindiColor).toBe(THEME_COLOUR);
    expect(s.gurmukhiColor).toBe(THEME_COLOUR);
    expect(s.hindiSize).toBe(48);
    expect(parseSettings({ hindiSize: 3 }).hindiSize).toBe(12);
  });
});
