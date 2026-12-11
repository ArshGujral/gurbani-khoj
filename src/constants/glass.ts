/**
 * Frosted glass: translucent panels that blur what is behind them (on the website and iPhone Safari),
 * with a hairline light edge and a soft shadow. In Classic and Dark the panel colours are solid.
 */
import { Platform, type ViewStyle } from 'react-native';

import type { Palette } from './theme';

const BLUR = 'blur(20px) saturate(160%)';

/** Style props React Native's types do not list but react-native-web passes on as CSS. */
const webBlur = (Platform.OS === 'web' ? { backdropFilter: BLUR, WebkitBackdropFilter: BLUR } : {}) as ViewStyle;

/**
 * A frosted panel. Blur only large, few surfaces (bars, sheets, cards): blurring many small items
 * at once (keys, tiles, list rows) makes phones stutter, and translucency alone reads as glass there.
 */
export function glass(theme: Palette, isStrong = false, hasBlur = false): ViewStyle {
  return {
    backgroundColor: isStrong ? theme.glassStrong : theme.glass,
    borderColor: theme.glassBorder,
    borderWidth: 1,
    ...(hasBlur ? webBlur : {}),
  };
}

/**
 * A selected item (chip, segment, primary button, pressed key): bright, clear glass with a lit top edge,
 * the same look as the tab bar's bubble. Text on it uses `theme.onInk` (kesri in the frosted themes).
 */
export function selectedGlass(theme: Palette): ViewStyle {
  return {
    backgroundColor: theme.ink,
    borderColor: theme.glassBorder,
    borderWidth: 1,
    boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.9), 0 4px 14px rgba(60, 35, 15, 0.14)',
  } as ViewStyle;
}

export const softShadow: ViewStyle = { boxShadow: '0 12px 32px rgba(40, 24, 10, 0.08)' };

/** Background of a page: the theme colour with a soft kesri glow, like light through frosted glass. */
export function backdrop(theme: Palette): ViewStyle {
  if (theme.glow === 'transparent') return { backgroundColor: theme.background };
  const image = [
    `radial-gradient(circle at 88% 8%, ${theme.glow}66 0%, ${theme.glow}00 38%)`,
    `radial-gradient(circle at 6% 92%, ${theme.glow}38 0%, ${theme.glow}00 36%)`,
    `radial-gradient(ellipse at 40% 45%, rgba(255, 255, 255, 0.10) 0%, rgba(255, 255, 255, 0) 70%)`,
  ].join(', ');
  const gradient = Platform.OS === 'web' ? { backgroundImage: image } : { experimental_backgroundImage: image };
  return { backgroundColor: theme.background, ...(gradient as ViewStyle) };
}
