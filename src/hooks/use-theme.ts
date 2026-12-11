import { Colors, type Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useOptionalSettings } from '@/providers/app-data';

/** 'light' or 'dark', honouring the user's theme setting over the system one. */
export function useSchemeName(): 'light' | 'dark' {
  const system = useColorScheme();
  const settings = useOptionalSettings();
  const preference = settings?.theme ?? 'system';
  if (preference !== 'system') return preference;
  return system === 'dark' ? 'dark' : 'light';
}

export function useTheme(): Palette {
  return Colors[useSchemeName()];
}
