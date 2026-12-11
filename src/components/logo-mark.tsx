/**
 * The Gurbani Khoj logo: ੴ over an open book, under a kesri arc of light.
 * It is drawn from layers (the book in left and right halves, ੴ and the arc) so it can move piece by
 * piece, and so the dark ink can follow the theme (light ink on dark themes).
 *
 * Animated, it plays once like a short title sequence: a closed book drops in, its cover swings open
 * on the spine (a 3D page turn) with the pages following, sparks of light rise from the fold, ੴ pops
 * up out of the book and the arc springs open over it. Then ੴ floats and the arc breathes while the app
 * loads. Reduced motion shows the finished logo, still. The website plays the same sequence in CSS
 * (scripts/finalize-web.ts) while its code downloads; keep the two in step.
 */
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View, type ImageStyle } from 'react-native';

import { useSchemeName, useTheme } from '@/hooks/use-theme';

const LAYERS = {
  arc: require('@/assets/images/logo/arc.png'),
  onkar: require('@/assets/images/logo/onkar.png'),
  coversLeft: require('@/assets/images/logo/covers-left.png'),
  coversRight: require('@/assets/images/logo/covers-right.png'),
  pagesLeft: require('@/assets/images/logo/pages-left.png'),
  pagesRight: require('@/assets/images/logo/pages-right.png'),
};
/** Width / height of the layer images. */
const ASPECT = 786 / 622;
/** The book's spine, where the cover hinges and the arc grows from (as % of the layer image). */
const SPINE = '50% 98%';
const KESRI = '#EA8826';
const NATIVE = Platform.OS !== 'web';

/** A smooth start and a soft landing, for the cover swinging open. */
const SWING = Easing.bezier(0.65, 0, 0.35, 1);
const SETTLE = Easing.bezier(0.22, 1, 0.36, 1);
/** Overshoots a little and settles back: things popping out. */
const POP = Easing.out(Easing.back(1.7));

/** Sparks rising from the fold: [x drift, height], in logo widths. */
const SPARKS = [
  [-0.2, 0.36],
  [-0.09, 0.48],
  [0.02, 0.55],
  [0.12, 0.44],
  [0.22, 0.33],
] as const;

type Timeline = {
  drop: Animated.Value;
  cover: Animated.Value;
  pages: Animated.Value;
  sparks: Animated.Value;
  onkar: Animated.Value;
  arc: Animated.Value;
  float: Animated.Value;
};

function play(value: Animated.Value, delay: number, duration: number, easing: (t: number) => number) {
  return Animated.timing(value, { toValue: 1, delay, duration, easing, useNativeDriver: NATIVE });
}

/** Plays the sequence once, then a slow float that loops until the logo unmounts. */
function useLogoTimeline(isAnimated: boolean): Timeline {
  const [t] = useState<Timeline>(() => {
    const start = isAnimated ? 0 : 1;
    return {
      drop: new Animated.Value(start),
      cover: new Animated.Value(start),
      pages: new Animated.Value(start),
      sparks: new Animated.Value(start),
      onkar: new Animated.Value(start),
      arc: new Animated.Value(start),
      float: new Animated.Value(0),
    };
  });

  useEffect(() => {
    if (!isAnimated) return;
    let isCancelled = false;
    let idle: Animated.CompositeAnimation | undefined;
    const sequence = Animated.parallel([
      play(t.drop, 0, 520, SETTLE),
      play(t.cover, 480, 820, SWING),
      play(t.pages, 600, 820, SWING),
      play(t.sparks, 1150, 900, Easing.out(Easing.quad)),
      play(t.onkar, 1180, 640, POP),
      play(t.arc, 1420, 720, Easing.out(Easing.back(1.2))),
    ]);

    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((isReduced) => {
        if (isCancelled) return;
        if (isReduced) {
          [t.drop, t.cover, t.pages, t.sparks, t.onkar, t.arc].forEach((v) => v.setValue(1));
          return;
        }
        sequence.start(({ finished }) => {
          if (!finished || isCancelled) return;
          idle = Animated.loop(
            Animated.sequence([
              Animated.timing(t.float, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
              Animated.timing(t.float, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
            ]),
          );
          idle.start();
        });
      });

    return () => {
      isCancelled = true;
      sequence.stop();
      idle?.stop();
    };
  }, [isAnimated, t]);

  return t;
}

function range(v: Animated.Value, from: number, to: number): Animated.AnimatedInterpolation<number>;
function range(v: Animated.Value, from: string, to: string): Animated.AnimatedInterpolation<string>;
function range(v: Animated.Value, from: number | string, to: number | string) {
  return v.interpolate({ inputRange: [0, 1], outputRange: [from, to] as never });
}

/** The right half swings from lying over the left half (a closed book) to open, turning on the spine. */
function swing(v: Animated.Value) {
  return { transformOrigin: SPINE, transform: [{ perspective: 700 }, { rotateY: range(v, '180deg', '0deg') }] } as ImageStyle;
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
  const ink = scheme === 'dark' ? { tintColor: theme.text } : null;
  const layer = (source: number, style?: object | null | (object | null)[]) => (
    <Animated.Image source={source} resizeMode="contain" style={[styles.layer, box, style]} />
  );

  return (
    <View style={box} accessible accessibilityRole="image" accessibilityLabel="Gurbani Khoj logo">
      {/* the arc springs open from the spine */}
      {layer(LAYERS.arc, {
        transformOrigin: SPINE,
        opacity: Animated.multiply(
          t.arc.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
          t.float.interpolate({ inputRange: [0, 1], outputRange: [1, 0.7] }),
        ),
        transform: [{ scale: range(t.arc, 0.35, 1) }, { rotate: range(t.arc, '-14deg', '0deg') }],
      })}
      <Animated.View
        style={[
          styles.layer,
          box,
          {
            opacity: t.drop,
            transform: [{ translateY: range(t.drop, -height * 0.22, 0) }, { scale: range(t.drop, 0.9, 1) }],
          },
        ]}>
        {layer(LAYERS.pagesLeft)}
        {layer(LAYERS.coversLeft, ink)}
        {layer(LAYERS.pagesRight, swing(t.pages))}
        {layer(LAYERS.coversRight, [ink, swing(t.cover)])}
      </Animated.View>
      {isAnimated
        ? SPARKS.map(([dx, rise], i) => (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={[
                styles.spark,
                {
                  left: width / 2 - 3,
                  top: height * 0.78,
                  opacity: t.sparks.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 0] }),
                  transform: [
                    { translateX: range(t.sparks, 0, dx * width) },
                    { translateY: range(t.sparks, 0, -rise * width) },
                    { scale: t.sparks.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.2, 1, 0.4] }) },
                  ],
                },
              ]}
            />
          ))
        : null}
      {/* ੴ pops up out of the book, then floats */}
      {layer(LAYERS.onkar, [
        ink,
        {
          opacity: t.onkar.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
          transform: [
            { translateY: Animated.add(range(t.onkar, height * 0.32, 0), range(t.float, 0, -3)) },
            { scale: range(t.onkar, 0.25, 1) },
          ],
        },
      ])}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0 },
  spark: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: KESRI },
});
