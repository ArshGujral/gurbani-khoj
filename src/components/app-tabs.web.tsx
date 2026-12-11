/**
 * Bottom tab bar for the website (native builds use the platform tab bar in app-tabs.tsx).
 * Liquid glass: a frosted bar with a clear, bright glass bubble behind the current tab. When the tab
 * changes, the bubble slides over with a spring and stretches a little while it moves, like a drop.
 * The bar floats over the screen, so the page runs behind its glass right to the bottom edge.
 * The bar steps aside while the built-in Gurbani keyboard is open, so the keyboard owns the bottom.
 */
import { usePathname } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { glass, softShadow } from '@/constants/glass';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { TabBarSpaceContext } from '@/hooks/use-tab-bar-space';
import { useSchemeName, useTheme } from '@/hooks/use-theme';
import { useIsTyping } from '@/hooks/use-typing-mode';

const TABS = [
  { name: 'index', href: '/', label: 'Home' },
  { name: 'search', href: '/search', label: 'Search' },
  { name: 'gutka', href: '/gutka', label: 'Gutka' },
  { name: 'favorites', href: '/favorites', label: 'Favorites' },
] as const;

const BAR_PADDING = 5;
/** How far the bubble stretches sideways while it travels. */
const STRETCH = 1.22;
const STRETCH_MS = 140;
/** Bar height before it has been measured: 44px buttons plus padding. */
const BAR_HEIGHT_GUESS = 44 + BAR_PADDING * 2;

/** Glass of the bubble: bright and clear, with a light top edge and a soft drop shadow. */
const BUBBLE_LIGHT = {
  backgroundColor: 'rgba(255, 255, 255, 0.62)',
  borderColor: 'rgba(255, 255, 255, 0.95)',
  boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(120, 80, 40, 0.10), 0 6px 18px rgba(60, 35, 15, 0.16)',
  backdropFilter: 'blur(6px) saturate(180%) brightness(1.08)',
  WebkitBackdropFilter: 'blur(6px) saturate(180%) brightness(1.08)',
} as ViewStyle;

const BUBBLE_DARK = {
  backgroundColor: 'rgba(255, 255, 255, 0.14)',
  borderColor: 'rgba(255, 255, 255, 0.28)',
  boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.35), inset 0 -1px 2px rgba(0, 0, 0, 0.25), 0 6px 18px rgba(0, 0, 0, 0.35)',
  backdropFilter: 'blur(6px) saturate(180%) brightness(1.2)',
  WebkitBackdropFilter: 'blur(6px) saturate(180%) brightness(1.2)',
} as ViewStyle;

function tabIndex(pathname: string): number {
  const found = TABS.findIndex((t) => t.href !== '/' && pathname.startsWith(t.href));
  return found === -1 ? 0 : found;
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & Pick<ComponentProps<typeof Pressable>, 'ref'>;

function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  const theme = useTheme();
  return (
    <Pressable {...props} role="tab" aria-selected={Boolean(isFocused)} style={styles.button}>
      <Text style={[styles.label, { color: isFocused ? theme.text : theme.textSecondary, fontWeight: isFocused ? '600' : '500' }]}>{children}</Text>
    </Pressable>
  );
}

/** Moves the bubble to the selected tab: a spring slide, stretching while it travels. */
function useBubble(index: number, slotWidth: number) {
  const [x] = useState(() => new Animated.Value(0));
  const [stretch] = useState(() => new Animated.Value(1));
  const hasPlaced = useRef(false);

  useEffect(() => {
    if (slotWidth === 0) return;
    const target = index * slotWidth;
    if (!hasPlaced.current) {
      // first layout: put it in place without a slide
      x.setValue(target);
      hasPlaced.current = true;
      return;
    }
    Animated.parallel([
      Animated.spring(x, { toValue: target, useNativeDriver: false, damping: 16, stiffness: 170, mass: 0.9 }),
      Animated.sequence([
        Animated.timing(stretch, { toValue: STRETCH, duration: STRETCH_MS, easing: Easing.out(Easing.quad), useNativeDriver: false }),
        Animated.spring(stretch, { toValue: 1, useNativeDriver: false, damping: 9, stiffness: 180 }),
      ]),
    ]).start();
  }, [index, slotWidth, x, stretch]);

  return { x, stretch };
}

export default function AppTabs() {
  const theme = useTheme();
  const scheme = useSchemeName();
  const insets = useSafeAreaInsets();
  const index = tabIndex(usePathname());
  const [barWidth, setBarWidth] = useState(0);
  const [barHeight, setBarHeight] = useState(BAR_HEIGHT_GUESS);
  const bottomGap = Math.max(insets.bottom, Spacing.two);
  const slotWidth = barWidth > 0 ? (barWidth - BAR_PADDING * 2) / TABS.length : 0;
  const bubble = useBubble(index, slotWidth);

  const isTyping = useIsTyping();
  // a hidden bar measures 0 wide; keep the last width so the bubble stays put
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0) setBarWidth(width);
    if (height > 0) setBarHeight(height);
  };

  return (
    <Tabs style={styles.root}>
      <TabBarSpaceContext.Provider value={isTyping ? 0 : barHeight + bottomGap}>
        <TabSlot style={styles.slot} />
      </TabBarSpaceContext.Provider>
      <TabList
        onLayout={onLayout}
        role="tablist"
        style={[isTyping && styles.hidden, styles.bar, glass(theme, false, true), softShadow, { bottom: bottomGap }]}>
        {slotWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.bubble,
              scheme === 'dark' ? BUBBLE_DARK : BUBBLE_LIGHT,
              { width: slotWidth, transform: [{ translateX: bubble.x }, { scaleX: bubble.stretch }] },
            ]}
          />
        ) : null}
        {TABS.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
            <TabButton>{tab.label}</TabButton>
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
  bar: {
    flexDirection: 'row',
    position: 'absolute',
    left: 0,
    right: 0,
    // centred, with a margin each side, and no wider than the content
    width: `calc(100% - ${Spacing.three * 2}px)` as unknown as number,
    marginHorizontal: 'auto',
    padding: BAR_PADDING,
    borderRadius: Radius.pill,
    maxWidth: MaxContentWidth,
  },
  bubble: {
    position: 'absolute',
    top: BAR_PADDING,
    bottom: BAR_PADDING,
    left: BAR_PADDING,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  hidden: { display: 'none' },
  // 44px tall touch targets
  button: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  label: { fontSize: 14 },
});
