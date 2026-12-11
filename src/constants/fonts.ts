/**
 * The classic Gurbani fonts (as bundled with Gurbani Searcher). They all draw the same ASCII
 * encoding: the Gurmukhi ones as Gurmukhi, the Hindi ones as Devanagari.
 * 'noto' means Unicode text in Noto Sans instead.
 */
export type GurmukhiFontId = 'amarlipi' | 'anmol' | 'gurbanilipi' | 'prabhki' | 'raaj' | 'raajaa' | 'ghw' | 'noto';
export type HindiFontId = 'gurbanihindi' | 'amarhindi' | 'apanihindi' | 'noto';

export interface FontChoice<Id extends string> {
  id: Id;
  label: string;
  /** Registered font family; null for the Unicode (Noto) option. */
  family: string | null;
}

export const GURMUKHI_FONTS: readonly FontChoice<GurmukhiFontId>[] = [
  { id: 'amarlipi', label: 'Amar Lipi', family: 'AmarLipi' },
  { id: 'anmol', label: 'Anmol', family: 'AnmolLipi' },
  { id: 'gurbanilipi', label: 'Gurbani Lipi', family: 'GurbaniLipi' },
  { id: 'prabhki', label: 'Prabhki', family: 'Prabhki' },
  { id: 'raaj', label: 'Raaj', family: 'Raaj' },
  { id: 'raajaa', label: 'Raajaa', family: 'Raajaa' },
  { id: 'ghw', label: 'GHW Adhiapak', family: 'GHWAdhiapak' },
  { id: 'noto', label: 'Noto Sans (Unicode)', family: null },
];

export const HINDI_FONTS: readonly FontChoice<HindiFontId>[] = [
  { id: 'gurbanihindi', label: 'Gurbani Hindi', family: 'GurbaniHindi' },
  { id: 'amarhindi', label: 'Amar Hindi', family: 'AmarHindi' },
  { id: 'apanihindi', label: 'Apani Hindi', family: 'ApaniHindi' },
  { id: 'noto', label: 'Noto Sans (Unicode)', family: null },
];

/** Font files, loaded on demand by family name. */
export const FONT_FILES: Readonly<Record<string, number>> = {
  AmarLipi: require('../../assets/fonts/AmarLipi.ttf'),
  AnmolLipi: require('../../assets/fonts/AnmolLipi.ttf'),
  GurbaniLipi: require('../../assets/fonts/GurbaniLipi.ttf'),
  Prabhki: require('../../assets/fonts/Prabhki.ttf'),
  Raaj: require('../../assets/fonts/Raaj.ttf'),
  Raajaa: require('../../assets/fonts/Raajaa.ttf'),
  GHWAdhiapak: require('../../assets/fonts/GHWAdhiapak.ttf'),
  GurbaniHindi: require('../../assets/fonts/GurbaniHindi.ttf'),
  AmarHindi: require('../../assets/fonts/AmarHindi.ttf'),
  ApaniHindi: require('../../assets/fonts/ApaniHindi.ttf'),
};

/** Font used for the on-screen keyboard keys and the search box. */
export const KEYBOARD_FONTS = { gurmukhi: 'GurbaniLipi', hindi: 'GurbaniHindi' } as const;

export function gurmukhiFamily(id: GurmukhiFontId): string | null {
  return GURMUKHI_FONTS.find((f) => f.id === id)?.family ?? null;
}

export function hindiFamily(id: HindiFontId): string | null {
  return HINDI_FONTS.find((f) => f.id === id)?.family ?? null;
}
