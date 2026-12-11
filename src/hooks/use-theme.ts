import { Palettes, type Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useOptionalSettings } from '@/providers/app-data';

type ThemeId = keyof typeof Palettes;

/** The theme in use: the user's choice, or Classic/Dark following the phone. */
export function useThemeId(): ThemeId {
  const system = useColorScheme();
  const preference = useOptionalSettings()?.theme ?? 'dark';
  if (preference !== 'system') return preference;
  return system === 'light' ? 'classic' : 'dark';
}

/** 'light' or 'dark', for the navigation chrome. */
export function useSchemeName(): 'light' | 'dark' {
  return useThemeId() === 'classic' ? 'light' : 'dark';
}

export function useTheme(): Palette {
  return Palettes[useThemeId()];
}
