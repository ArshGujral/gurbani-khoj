/** The app's one language (Gurmukhi or Hindi), chosen with the keyboard, and helpers to show text in it. */
import { GurbaniFonts } from '@/constants/theme';
import { toDevanagari } from '@/lib/gurmukhi/to-devanagari';
import type { KeyboardLanguage } from '@/lib/settings';
import { useOptionalSettings } from '@/providers/app-data';

export type Script = KeyboardLanguage;

const GURMUKHI_LETTERS = /[\u0A00-\u0A7F]/;

/** Gurmukhi words in a string, shown in the given script; other text (English, digits) is kept. */
export function inScript(text: string, script: Script): string {
  return script === 'hindi' && GURMUKHI_LETTERS.test(text) ? toDevanagari(text) : text;
}

export function scriptFont(script: Script): string {
  return script === 'hindi' ? GurbaniFonts.devanagari : GurbaniFonts.gurmukhi;
}

/** The current language; Gurmukhi before settings have loaded. */
export function useScript(): { script: Script; text: (gurmukhi: string) => string; fontFamily: string } {
  const script: Script = useOptionalSettings()?.keyboardLanguage === 'hindi' ? 'hindi' : 'gurmukhi';
  return { script, text: (gurmukhi) => inScript(gurmukhi, script), fontFamily: scriptFont(script) };
}
