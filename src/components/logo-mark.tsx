/**
 * The Gurbani Khoj logo: ੴ over an open book, under a kesri arc of light.
 * It is drawn from four layers (arc, pages, ੴ, covers) so it can be animated piece by piece and so the
 * dark ink can follow the theme (light ink on dark themes).
 *
 * Animated, it plays once: the book's covers rise, its pages open, ੴ settles in, and the arc sweeps
 * over from left to right; then the arc breathes softly while the app loads. Reduced motion shows it still.
 */
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, View } from 'react-native';

import { useSchemeName, useTheme } from '@/hooks/use-theme';

const LAYERS = {
  arc: require('@/assets/images/logo/arc.png'),
  pages: require('@/assets/images/logo/pages.png'),
  onkar: require('@/assets/images/logo/onkar.png'),
  covers: require('@/assets/images/logo/covers.png'),
};
/** Width / height of the layer images. */
const ASPECT = 786 / 622;

type Timeline = {
  covers: Animated.Value;
  pages: Animated.Value;
  onkar: Animated.Value;
  arc: Animated.Value;
  glow: Animated.Value;
};

function step(value: Animated.Value, delay: number, duration: number) {
  return Animated.timing(value, { toValue: 1, delay, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false });
}

/** Plays the intro once, then a soft breathing of the arc that loops until the logo unmounts. */
function useLogoTimeline(isAnimated: boolean): Timeline {
  const [t] = useState<Timeline>(() => {
    const start = isAnimated ? 0 : 1;
    return {
      covers: new Animated.Value(start),
      pages: new Animated.Value(start),
      onkar: new Animated.Value(start),
      arc: new Animated.Value(start),
      glow: new Animated.Value(0),
    };
  });

  useEffect(() => {
    if (!isAnimated) return;
    let isCancelled = false;
    let loop: Animated.CompositeAnimation | undefined;
    const intro = Animated.parallel([step(t.covers, 0, 520), step(t.pages, 280, 560), step(t.onkar, 640, 620), step(t.arc, 980, 900)]);

    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((isReduced) => {
        if (isCancelled) return;
        if (isReduced) {
          [t.covers, t.pages, t.onkar, t.arc].forEach((v) => v.setValue(1));
          return;
        }
        intro.start(({ finished }) => {
          if (!finished || isCancelled) return;
          loop = Animated.loop(
            Animated.sequence([
              Animated.timing(t.glow, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
              Animated.timing(t.glow, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
            ]),
          );
          loop.start();
        });
      });

    return () => {
      isCancelled = true;
      intro.stop();
      loop?.stop();
    };
  }, [isAnimated, t]);

  return t;
}

type Props = {
  /** Width in px; the height follows the logo's shape. */
  width: number;
  isAnimated?: boolean;
};

export function LogoMark({ width, isAnimated = false }: Props) {
  const theme = useTheme();
  const scheme = useSchemeName();
  const t = useLogoTimeline(isAnimated);
  const height = width / ASPECT;
  const box = { width, height };
  // the original ink is a warm near-black; on dark themes it turns to the theme's light text colour
  const ink = scheme === 'dark' ? theme.text : undefined;

  const rise = (v: Animated.Value, by: number) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [by, 0] }) }],
  });
  const arcWidth = t.arc.interpolate({ inputRange: [0, 1], outputRange: [0, width] });
  const arcGlow = t.glow.interpolate({ inputRange: [0, 1], outputRange: [1, 0.62] });

  return (
    <View style={box} accessible accessibilityRole="image" accessibilityLabel="Gurbani Khoj logo">
      {/* the arc sweeps in from the left: a window that widens over the full-width image */}
      <Animated.View style={[styles.layer, styles.clip, { width: arcWidth, height, opacity: arcGlow }]}>
        <Image source={LAYERS.arc} style={box} resizeMode="contain" />
      </Animated.View>
      <Animated.Image
        source={LAYERS.pages}
        resizeMode="contain"
        style={[
          styles.layer,
          box,
          {
            opacity: t.pages,
            transform: [{ scaleX: t.pages.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }],
          },
        ]}
      />
      <Animated.Image source={LAYERS.covers} resizeMode="contain" style={[styles.layer, box, ink ? { tintColor: ink } : null, rise(t.covers, 14)]} />
      <Animated.Image
        source={LAYERS.onkar}
        resizeMode="contain"
        style={[
          styles.layer,
          box,
          ink ? { tintColor: ink } : null,
          {
            opacity: t.onkar,
            transform: [
              { translateY: t.onkar.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
              { scale: t.onkar.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
            ],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0 },
  clip: { overflow: 'hidden' },
});
