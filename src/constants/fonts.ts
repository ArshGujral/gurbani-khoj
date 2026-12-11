/**
 * The classic Gurbani fonts (as bundled with Gurbani Searcher). They draw the shared ASCII encoding
 * as Gurmukhi; 'noto' means Unicode text in Noto Sans instead.
 *
 * Hindi is always Unicode Devanagari (Noto Sans Devanagari). The classic Hindi fonts reuse the
 * Gurmukhi codes but draw addak, pairin letters, tippi and bindi differently (ਚੱਕ੍ਰ came out as
 * "च्क"), so they cannot show Gurbani faithfully. Gurbani Hindi is kept only for keyboard keys.
 */
export type GurmukhiFontId = 'amarlipi' | 'anmol' | 'gurbanilipi' | 'prabhki' | 'raaj' | 'raajaa' | 'ghw' | 'noto';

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
};

/** Font used for the on-screen keyboard keys and the search box. */
export const KEYBOARD_FONTS = { gurmukhi: 'GurbaniLipi', hindi: 'GurbaniHindi' } as const;

export function gurmukhiFamily(id: GurmukhiFontId): string | null {
  return GURMUKHI_FONTS.find((f) => f.id === id)?.family ?? null;
}
