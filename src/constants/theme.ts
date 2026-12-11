/**
 * Visual language. Frosted (the default): warm sand, frosted-glass panels, near-black pill buttons and
 * one soft kesri glow behind the page. Classic and Dark keep Gurbani Searcher's original colours.
 */
import '@/global.css';

import { Platform } from 'react-native';

/** Gurbani Searcher's colour themes (Classic, Dark and Dark Cursive), with kesri as the accent. */
const classic = {
  text: '#000000',
  textSecondary: '#5F5F5F',
  background: '#FFFFFF',
  backgroundElement: '#F3F1EC',
  backgroundSelected: '#FFF5EE',
  border: '#DDD8CF',
  accent: '#B5520B',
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
  accentSoft: '#33240F',
  onAccent: '#1A1208',
  gurbani: '#FFF8DC',
  hindi: '#8FD3FF',
  translationEnglish: '#D3D3D3',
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
  textSecondary: '#7A716A',
  background: '#EEE7DF',
  backgroundElement: '#F7F3EE',
  backgroundSelected: 'rgba(255, 255, 255, 0.7)',
  border: 'rgba(30, 27, 24, 0.10)',
  accent: '#DE6F28',
  accentSoft: 'rgba(222, 111, 40, 0.13)',
  onAccent: '#FFFFFF',
  gurbani: '#2A2420',
  hindi: '#3F5F8A',
  translationEnglish: '#3A342F',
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
  accentSoft: 'rgba(240, 151, 75, 0.16)',
  onAccent: '#1A120A',
  gurbani: '#F6EBDD',
  hindi: '#8FD3FF',
  translationEnglish: '#D6CFC7',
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

/** Light and dark palettes, for the navigation chrome. */
export const Colors = { light: frosted, dark: frostedDark } as const;

export type ThemeColor = keyof typeof classic;
export type Palette = { readonly [K in ThemeColor]: string };

/** Font families registered in the root layout. */
export const GurbaniFonts = {
  gurmukhi: 'NotoSansGurmukhi_400Regular',
  gurmukhiBold: 'NotoSansGurmukhi_700Bold',
  devanagari: 'NotoSansDevanagari_400Regular',
} as const;

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = { small: 10, medium: 16, large: 24, pill: 999 } as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
