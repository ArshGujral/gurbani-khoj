/**
 * Visual language: warm paper and deep neela ink, with kesri (saffron) as the one accent.
 * Light mode reads like a printed gutka; dark mode like lamplight at Amrit Vela.
 */
import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1C1A17',
    textSecondary: '#6B6359',
    background: '#FBF7F0',
    backgroundElement: '#F2EBDF',
    backgroundSelected: '#E8DDCB',
    border: '#E2D7C5',
    accent: '#C2620E',
    accentSoft: '#F6E3CF',
    onAccent: '#FFFFFF',
    gurbani: '#17244A',
    vishraamShort: '#2E7D5B',
    vishraamLong: '#C2620E',
    danger: '#B3261E',
  },
  dark: {
    text: '#F1ECE3',
    textSecondary: '#A89F92',
    background: '#0F131C',
    backgroundElement: '#181E2A',
    backgroundSelected: '#232B3B',
    border: '#2A3244',
    accent: '#F0A04B',
    accentSoft: '#3A2A1A',
    onAccent: '#1A1208',
    gurbani: '#F7E7C6',
    vishraamShort: '#7FD1A8',
    vishraamLong: '#F0A04B',
    danger: '#F2B8B5',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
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
