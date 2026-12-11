/**
 * Visual language. Frosted (the default): warm sand, frosted-glass panels, near-black pill buttons and
 * one soft kesri glow behind the page. Classic and Dark keep Gurbani Searcher's original colours.
 */
import '@/global.css';

import { Platform } from 'react-native';

import { Palettes, type Palette, type ThemeColor } from './palettes';

export { Palettes, type Palette, type ThemeColor };

/** Light and dark palettes, for the navigation chrome. */
export const Colors = { light: Palettes.frosted, dark: Palettes['frosted-dark'] } as const;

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
