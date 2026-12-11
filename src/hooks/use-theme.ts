import { Palettes, type Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useOptionalSettings } from '@/providers/app-data';

type ThemeId = keyof typeof Palettes;

const LIGHT_THEMES: readonly ThemeId[] = ['frosted', 'classic'];

/** The theme in use: the user's choice, or Frosted light/dark following the phone. */
export function useThemeId(): ThemeId {
  const system = useColorScheme();
  const preference = useOptionalSettings()?.theme ?? 'frosted';
  if (preference !== 'system') return preference;
  return system === 'dark' ? 'frosted-dark' : 'frosted';
}

/** 'light' or 'dark', for the navigation chrome and status bar. */
export function useSchemeName(): 'light' | 'dark' {
  return LIGHT_THEMES.includes(useThemeId()) ? 'light' : 'dark';
}

export function useTheme(): Palette {
  return Palettes[useThemeId()];
}
