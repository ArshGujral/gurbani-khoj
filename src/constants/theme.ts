/**
 * Visual language: warm paper and deep neela ink, with kesri (saffron) as the one accent.
 * Light mode reads like a printed gutka; dark mode like lamplight at Amrit Vela.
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
};

export const Palettes = { classic, dark, 'dark-cursive': dark } as const;

/** Light and dark palettes, for the navigation chrome. */
export const Colors = { light: classic, dark } as const;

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

export const Radius = { small: 8, medium: 14, pill: 999 } as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
