/** App settings: defaults, validation and merging of stored values. */
import type { GurmukhiFontId, HindiFontId } from '../constants/fonts';
import type { MatchPosition, SearchMode } from './search/query';
import { ALL_SOURCES, type SourceId } from './db/types';

/** Frosted glass (light and dark), Gurbani Searcher's colour themes, or following the phone's light/dark setting. */
export type ThemePreference = 'frosted' | 'frosted-dark' | 'system' | 'classic' | 'dark' | 'dark-cursive';

/** Script Gurbani is shown in. */
export type ShabadLanguage = 'gurmukhi' | 'hindi' | 'both';

export type KeyboardLanguage = 'gurmukhi' | 'hindi';

/** How Saved shabads are grouped. */
export type FavoritesGroupBy = 'shabad' | 'raag' | 'author' | 'tag';

/** AutoScroll view: line by line with translations. Granth view: Gurbani only, flowing like a pothi page. */
export type ReadingView = 'autoscroll' | 'granth';

export type ShareFormat = 'image' | 'text';

/** How reading lines (Gurbani, transliteration, translations) sit across the page. */
export type TextAlignment = 'left' | 'center' | 'right';

/** Translation / teeka layers that can be shown under each line. */
export type TranslationKey = 'en' | 'pa' | 'pa_arth' | 'pa_bhav' | 'faridkot' | 'hi' | 'hi_arth' | 'hi_bhav';

export interface Settings {
  searchMode: SearchMode;
  matchPosition: MatchPosition;
  fuzzy: boolean;
  sources: SourceId[];
  onePerShabad: boolean;
  maxHits: number;
  builtinKeyboard: boolean;
  keyboardLanguage: KeyboardLanguage;
  translations: TranslationKey[];
  showTransliteration: boolean;
  shabadLanguage: ShabadLanguage;
  gurmukhiFont: GurmukhiFontId;
  hindiFont: HindiFontId;
  showVishraam: boolean;
  larivaar: boolean;
  gurmukhiSize: number;
  hindiSize: number;
  translationSize: number;
  theme: ThemePreference;
  readingView: ReadingView;
  granthBorder: boolean;
  /** Reading pages: left, centred (the default, like a gutka) or right. */
  textAlign: TextAlignment;
  /** Show the auto-scroll button on reading pages. */
  autoScroll: boolean;
  autoScrollSpeed: number;
  favoritesGroupBy: FavoritesGroupBy;
  shareFormat: ShareFormat;
  baniOrder: number[];
  keepScreenOn: boolean;
  /** Which look the user has been moved to (see DESIGN_VERSION). */
  designVersion: number;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  searchMode: 'first-letters',
  matchPosition: 'start',
  fuzzy: false,
  sources: ['sggs'],
  onePerShabad: true,
  maxHits: 200,
  builtinKeyboard: true,
  keyboardLanguage: 'gurmukhi',
  translations: ['en', 'pa'],
  showTransliteration: true,
  shabadLanguage: 'gurmukhi',
  gurmukhiFont: 'amarlipi',
  hindiFont: 'gurbanihindi',
  showVishraam: true,
  larivaar: false,
  gurmukhiSize: 24,
  hindiSize: 22,
  translationSize: 15,
  theme: 'frosted',
  readingView: 'autoscroll',
  granthBorder: true,
  textAlign: 'center',
  autoScroll: true,
  autoScrollSpeed: 3,
  favoritesGroupBy: 'shabad',
  shareFormat: 'image',
  baniOrder: [],
  keepScreenOn: true,
  designVersion: 0,
};

/** Version 2 is the frosted glass look: on first start after it arrived, the theme switches to Frosted once. */
export const DESIGN_VERSION = 2;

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

/** Choices offered for the main search's maximum number of results. */
export const MAX_HITS_CHOICES: readonly number[] = [50, 100, 200, 500];

const SEARCH_MODES: readonly SearchMode[] = ['first-letters', 'words', 'ang'];
const POSITIONS: readonly MatchPosition[] = ['start', 'anywhere', 'exact'];
const THEMES: readonly ThemePreference[] = ['frosted', 'frosted-dark', 'system', 'classic', 'dark', 'dark-cursive'];
const LANGUAGES: readonly ShabadLanguage[] = ['gurmukhi', 'hindi', 'both'];
const KEYBOARD_LANGUAGES: readonly KeyboardLanguage[] = ['gurmukhi', 'hindi'];
const GURMUKHI_FONT_IDS: readonly GurmukhiFontId[] = ['amarlipi', 'anmol', 'gurbanilipi', 'prabhki', 'raaj', 'raajaa', 'ghw', 'noto'];
const HINDI_FONT_IDS: readonly HindiFontId[] = ['gurbanihindi', 'amarhindi', 'apanihindi', 'noto'];
const GROUPS: readonly FavoritesGroupBy[] = ['shabad', 'raag', 'author', 'tag'];
const VIEWS: readonly ReadingView[] = ['autoscroll', 'granth'];
const SHARE_FORMATS: readonly ShareFormat[] = ['image', 'text'];
const ALIGNMENTS: readonly TextAlignment[] = ['left', 'center', 'right'];
const TRANSLATIONS = Object.keys(TRANSLATION_LABELS) as TranslationKey[];

export const FONT_MIN = 12;
export const FONT_MAX = 48;
const SPEED_MIN = 1;
const SPEED_MAX = 10;

function oneOf<T>(allowed: readonly T[], value: unknown, fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function intIn(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

function subset<T>(allowed: readonly T[], value: unknown, fallback: T[]): T[] {
  if (!Array.isArray(value)) return fallback;
  return allowed.filter((item) => value.includes(item));
}

function idList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is number => Number.isInteger(v) && v > 0);
}

/** Older versions stored a light/dark theme and a Hindi on/off switch. */
function legacyTheme(value: unknown): unknown {
  return value === 'light' ? 'classic' : value;
}

function legacyLanguage(stored: Readonly<Record<string, unknown>>): unknown {
  if (stored.shabadLanguage !== undefined) return stored.shabadLanguage;
  return stored.hindiScript === true ? 'hindi' : undefined;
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
    maxHits: oneOf(MAX_HITS_CHOICES, stored.maxHits, d.maxHits),
    builtinKeyboard: bool(stored.builtinKeyboard, d.builtinKeyboard),
    keyboardLanguage: oneOf(KEYBOARD_LANGUAGES, stored.keyboardLanguage, d.keyboardLanguage),
    translations: subset(TRANSLATIONS, stored.translations, [...d.translations]),
    showTransliteration: bool(stored.showTransliteration, d.showTransliteration),
    shabadLanguage: oneOf(LANGUAGES, legacyLanguage(stored), d.shabadLanguage),
    gurmukhiFont: oneOf(GURMUKHI_FONT_IDS, stored.gurmukhiFont, d.gurmukhiFont),
    hindiFont: oneOf(HINDI_FONT_IDS, stored.hindiFont, d.hindiFont),
    showVishraam: bool(stored.showVishraam, d.showVishraam),
    larivaar: bool(stored.larivaar, d.larivaar),
    gurmukhiSize: intIn(stored.gurmukhiSize, FONT_MIN, FONT_MAX, d.gurmukhiSize),
    hindiSize: intIn(stored.hindiSize, FONT_MIN, FONT_MAX, d.hindiSize),
    translationSize: intIn(stored.translationSize, FONT_MIN, FONT_MAX, d.translationSize),
    theme: oneOf(THEMES, legacyTheme(stored.theme), d.theme),
    readingView: oneOf(VIEWS, stored.readingView, d.readingView),
    granthBorder: bool(stored.granthBorder, d.granthBorder),
    textAlign: oneOf(ALIGNMENTS, stored.textAlign, d.textAlign),
    autoScroll: typeof stored.autoScroll === 'boolean' ? stored.autoScroll : d.autoScroll,
    autoScrollSpeed: intIn(stored.autoScrollSpeed, SPEED_MIN, SPEED_MAX, d.autoScrollSpeed),
    favoritesGroupBy: oneOf(GROUPS, stored.favoritesGroupBy, d.favoritesGroupBy),
    shareFormat: oneOf(SHARE_FORMATS, stored.shareFormat, d.shareFormat),
    baniOrder: idList(stored.baniOrder),
    keepScreenOn: bool(stored.keepScreenOn, d.keepScreenOn),
    designVersion: intIn(stored.designVersion, 0, DESIGN_VERSION, d.designVersion),
  };
}

/** Each Punjabi translation layer and its Hindi counterpart (Faridkot has none of its own; the Hindi meaning stands in). */
const PUNJABI_TO_HINDI: Readonly<Partial<Record<TranslationKey, TranslationKey>>> = { pa: 'hi', pa_arth: 'hi_arth', pa_bhav: 'hi_bhav', faridkot: 'hi_bhav' };
const HINDI_TO_PUNJABI: Readonly<Partial<Record<TranslationKey, TranslationKey>>> = { hi: 'pa', hi_arth: 'pa_arth', hi_bhav: 'pa_bhav' };

function swapTranslations(keys: readonly TranslationKey[], to: KeyboardLanguage): TranslationKey[] {
  const map = to === 'hindi' ? PUNJABI_TO_HINDI : HINDI_TO_PUNJABI;
  const swapped = keys.map((k) => map[k] ?? k);
  return TRANSLATIONS.filter((k) => swapped.includes(k));
}

/**
 * One language for the whole app: choosing Gurmukhi or Hindi (on the keyboard or as the shabad
 * script) sets the keyboard, the Gurbani script and the translation layers together. Choosing
 * "Both" for shabads leaves the rest as it is.
 */
export function linkLanguage(current: Settings, patch: Partial<Settings>): Partial<Settings> {
  const chosen = patch.keyboardLanguage ?? (patch.shabadLanguage === 'gurmukhi' || patch.shabadLanguage === 'hindi' ? patch.shabadLanguage : undefined);
  if (!chosen) return patch;
  return {
    ...patch,
    keyboardLanguage: chosen,
    shabadLanguage: chosen,
    translations: swapTranslations(patch.translations ?? current.translations, chosen),
  };
}
