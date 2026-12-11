import { DEFAULT_SETTINGS, linkLanguage } from '@/lib/settings';

describe('linkLanguage', () => {
  it('switching the keyboard to Hindi makes shabads and translations Hindi', () => {
    const current = { ...DEFAULT_SETTINGS, translations: ['en', 'pa', 'faridkot'] as const };
    const patch = linkLanguage({ ...current, translations: [...current.translations] }, { keyboardLanguage: 'hindi' });
    expect(patch).toEqual({ keyboardLanguage: 'hindi', shabadLanguage: 'hindi', translations: ['en', 'hi', 'hi_bhav'] });
  });

  it('switching back to Gurmukhi restores Punjabi translations', () => {
    const current = { ...DEFAULT_SETTINGS, keyboardLanguage: 'hindi' as const, shabadLanguage: 'hindi' as const, translations: ['en' as const, 'hi' as const] };
    expect(linkLanguage(current, { keyboardLanguage: 'gurmukhi' })).toEqual({ keyboardLanguage: 'gurmukhi', shabadLanguage: 'gurmukhi', translations: ['en', 'pa'] });
  });

  it('choosing Hindi as the shabad script also switches the keyboard', () => {
    expect(linkLanguage(DEFAULT_SETTINGS, { shabadLanguage: 'hindi' }).keyboardLanguage).toBe('hindi');
  });

  it('choosing both scripts, or any other setting, changes nothing else', () => {
    expect(linkLanguage(DEFAULT_SETTINGS, { shabadLanguage: 'both' })).toEqual({ shabadLanguage: 'both' });
    expect(linkLanguage(DEFAULT_SETTINGS, { larivaar: true })).toEqual({ larivaar: true });
  });
});
