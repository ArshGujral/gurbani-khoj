/** App settings: defaults, validation and merging of stored values. */
import type { MatchPosition, SearchMode } from './search/query';
import { ALL_SOURCES, type SourceId } from './db/types';

export type ThemePreference = 'system' | 'light' | 'dark';

/** Translation / teeka layers that can be shown under each line. */
export type TranslationKey = 'en' | 'pa' | 'pa_arth' | 'pa_bhav' | 'faridkot' | 'hi' | 'hi_arth' | 'hi_bhav';

export interface Settings {
  searchMode: SearchMode;
  matchPosition: MatchPosition;
  fuzzy: boolean;
  sources: SourceId[];
  onePerShabad: boolean;
  translations: TranslationKey[];
  showTransliteration: boolean;
  hindiScript: boolean;
  showVishraam: boolean;
  larivaar: boolean;
  gurmukhiSize: number;
  translationSize: number;
  theme: ThemePreference;
  keepScreenOn: boolean;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  searchMode: 'first-letters',
  matchPosition: 'start',
  fuzzy: false,
  sources: ['sggs'],
  onePerShabad: true,
  translations: ['en', 'pa'],
  showTransliteration: true,
  hindiScript: false,
  showVishraam: true,
  larivaar: false,
  gurmukhiSize: 22,
  translationSize: 15,
  theme: 'system',
  keepScreenOn: true,
};

export const TRANSLATION_LABELS: Readonly<Record<TranslationKey, string>> = {
  en: 'English — Dr. Sant Singh Khalsa (SGGS)',
  pa: 'Punjabi translation — Bhai Manmohan Singh',
  pa_arth: 'Punjabi teeka: word meanings — Prof. Sahib Singh',
  pa_bhav: 'Punjabi teeka: meaning — Prof. Sahib Singh',
  faridkot: 'Faridkot Wala Teeka',
  hi: 'Hindi translation',
  hi_arth: 'Hindi teeka: word meanings',
  hi_bhav: 'Hindi teeka: meaning',
};

const SEARCH_MODES: readonly SearchMode[] = ['first-letters', 'words', 'ang'];
const POSITIONS: readonly MatchPosition[] = ['start', 'anywhere', 'exact'];
const THEMES: readonly ThemePreference[] = ['system', 'light', 'dark'];
const TRANSLATIONS = Object.keys(TRANSLATION_LABELS) as TranslationKey[];

const FONT_MIN = 12;
const FONT_MAX = 48;

function oneOf<T>(allowed: readonly T[], value: unknown, fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function size(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(value))) : fallback;
}

function subset<T>(allowed: readonly T[], value: unknown, fallback: T[]): T[] {
  if (!Array.isArray(value)) return fallback;
  return allowed.filter((item) => value.includes(item));
}

/** Builds valid settings from stored (untrusted) values, falling back to defaults. */
export function parseSettings(stored: Readonly<Record<string, unknown>>): Settings {
  const d = DEFAULT_SETTINGS;
  const sources = subset(ALL_SOURCES, stored.sources, [...d.sources]);
  return {
    searchMode: oneOf(SEARCH_MODES, stored.searchMode, d.searchMode),
    matchPosition: oneOf(POSITIONS, stored.matchPosition, d.matchPosition),
    fuzzy: bool(stored.fuzzy, d.fuzzy),
    sources: sources.length > 0 ? sources : [...d.sources],
    onePerShabad: bool(stored.onePerShabad, d.onePerShabad),
    translations: subset(TRANSLATIONS, stored.translations, [...d.translations]),
    showTransliteration: bool(stored.showTransliteration, d.showTransliteration),
    hindiScript: bool(stored.hindiScript, d.hindiScript),
    showVishraam: bool(stored.showVishraam, d.showVishraam),
    larivaar: bool(stored.larivaar, d.larivaar),
    gurmukhiSize: size(stored.gurmukhiSize, d.gurmukhiSize),
    translationSize: size(stored.translationSize, d.translationSize),
    theme: oneOf(THEMES, stored.theme, d.theme),
    keepScreenOn: bool(stored.keepScreenOn, d.keepScreenOn),
  };
}
