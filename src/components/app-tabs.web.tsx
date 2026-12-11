/** Bottom tab bar for the website (native builds use the platform tab bar in app-tabs.tsx). */
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { glass, softShadow } from '@/constants/glass';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & Pick<ComponentProps<typeof Pressable>, 'ref'>;

function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  const theme = useTheme();
  return (
    <Pressable {...props} accessibilityRole="tab" accessibilityState={{ selected: isFocused }} style={styles.button}>
      <View style={[styles.pill, isFocused && { backgroundColor: theme.ink }]}>
        <Text style={[styles.label, { color: isFocused ? theme.onInk : theme.textSecondary }]}>{children}</Text>
      </View>
    </Pressable>
  );
}

export default function AppTabs() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
      <TabList style={[styles.bar, glass(theme, true, true), softShadow, { marginBottom: Math.max(insets.bottom, Spacing.two) }]}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton>Home</TabButton>
        </TabTrigger>
        <TabTrigger name="search" href="/search" asChild>
          <TabButton>Search</TabButton>
        </TabTrigger>
        <TabTrigger name="gutka" href="/gutka" asChild>
          <TabButton>Gutka</TabButton>
        </TabTrigger>
        <TabTrigger name="favorites" href="/favorites" asChild>
          <TabButton>Favorites</TabButton>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 5,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.one,
    borderRadius: Radius.pill,
    width: 'auto',
    maxWidth: MaxContentWidth,
    alignSelf: 'stretch',
  },
  button: { flex: 1, alignItems: 'stretch' },
  pill: { paddingVertical: 10, borderRadius: Radius.pill, alignItems: 'center' },
  label: { fontSize: 14, fontWeight: '500' },
});
