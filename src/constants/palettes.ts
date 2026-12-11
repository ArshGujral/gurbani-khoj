/**
 * The colour themes. Gurbani colours are fixed per theme (not user-chosen): Gurmukhi, Hindi (Devanagari)
 * and English always differ, so a reader showing several can tell them apart at a glance.
 * Pure data, so tests can check contrast without the React Native runtime.
 */

/** Gurbani Searcher's colour themes (Classic, Dark and Dark Cursive), with kesri as the accent. */
const classic = {
  text: '#000000',
  textSecondary: '#5F5F5F',
  background: '#FFFFFF',
  backgroundElement: '#F3F1EC',
  backgroundSelected: '#FFF5EE',
  border: '#DDD8CF',
  accent: '#B5520B',
  /** Kesri dark enough for small text (4.5:1 on the page). */
  accentText: '#A34A0A',
  accentSoft: '#FFF0E0',
  onAccent: '#FFFFFF',
  gurbani: '#4B0082',
  hindi: '#800000',
  translationEnglish: '#000000',
  translationPunjabi: '#3F523A',
  translationHindi: '#800000',
  vishraamShort: '#1F7A4D',
  vishraamLong: '#C2410C',
  danger: '#B3261E',
  /** Frosted panels (cards, chips); solid in the original themes. */
  glass: '#F3F1EC',
  glassBorder: '#DDD8CF',
  /** Opaque-looking panel for sheets over text. */
  glassStrong: '#F3F1EC',
  /** Pill buttons and selected chips. */
  ink: '#1E1B18',
  onInk: '#FFFFFF',
  /** The soft glow behind the page; transparent for no glow. */
  glow: 'transparent',
};

const dark = {
  text: '#F2EFE8',
  textSecondary: '#A8A39A',
  background: '#000000',
  backgroundElement: '#141414',
  backgroundSelected: '#262018',
  border: '#2E2E2E',
  accent: '#F0A04B',
  accentText: '#F0A04B',
  accentSoft: '#33240F',
  onAccent: '#1A1208',
  gurbani: '#FFF8DC',
  hindi: '#8FD3FF',
  translationEnglish: '#E6C49A',
  translationPunjabi: '#ACB507',
  translationHindi: '#D2B48C',
  vishraamShort: '#7FD1A8',
  vishraamLong: '#F0A04B',
  danger: '#F2B8B5',
  glass: '#141414',
  glassBorder: '#2E2E2E',
  glassStrong: '#141414',
  ink: '#F2EFE8',
  onInk: '#000000',
  glow: 'transparent',
};

const frosted = {
  text: '#1E1B18',
  textSecondary: '#645B54',
  background: '#EEE7DF',
  backgroundElement: '#F7F3EE',
  backgroundSelected: 'rgba(255, 255, 255, 0.7)',
  border: 'rgba(30, 27, 24, 0.10)',
  accent: '#DE6F28',
  accentText: '#A84B14',
  accentSoft: 'rgba(222, 111, 40, 0.13)',
  onAccent: '#FFFFFF',
  gurbani: '#2A2420',
  hindi: '#3F5F8A',
  translationEnglish: '#6B4426',
  translationPunjabi: '#5D6B3A',
  translationHindi: '#3F5F8A',
  vishraamShort: '#2F7A55',
  vishraamLong: '#D0652A',
  danger: '#B3261E',
  glass: 'rgba(255, 255, 255, 0.42)',
  glassBorder: 'rgba(255, 255, 255, 0.75)',
  glassStrong: 'rgba(247, 243, 238, 0.86)',
  ink: 'rgba(255, 255, 255, 0.88)',
  onInk: '#B9541A',
  glow: '#F08A3C',
};

const frostedDark = {
  text: '#F3EDE6',
  textSecondary: '#A89F96',
  background: '#15110E',
  backgroundElement: '#221C18',
  backgroundSelected: 'rgba(255, 255, 255, 0.08)',
  border: 'rgba(255, 255, 255, 0.10)',
  accent: '#F0974B',
  accentText: '#F6A866',
  accentSoft: 'rgba(240, 151, 75, 0.16)',
  onAccent: '#1A120A',
  gurbani: '#F6EBDD',
  hindi: '#8FD3FF',
  translationEnglish: '#E6C49A',
  translationPunjabi: '#C9C27A',
  translationHindi: '#8FD3FF',
  vishraamShort: '#7FD1A8',
  vishraamLong: '#F0974B',
  danger: '#F2B8B5',
  glass: 'rgba(255, 255, 255, 0.06)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  glassStrong: 'rgba(34, 28, 24, 0.88)',
  ink: 'rgba(255, 255, 255, 0.18)',
  onInk: '#F6A866',
  glow: '#C8581C',
};

export const Palettes = { frosted, 'frosted-dark': frostedDark, classic, dark, 'dark-cursive': dark } as const;

export type ThemeColor = keyof typeof classic;
export type Palette = { readonly [K in ThemeColor]: string };
