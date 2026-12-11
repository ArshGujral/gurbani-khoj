/**
 * Floating settings: a frosted panel over the lower part of a screen. What is above stays visible,
 * so every change shows at once. Used on the reading screens and on Search.
 */
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReadingSettings } from '@/components/reading-settings';
import { glass, softShadow } from '@/constants/glass';
import { Button, Txt } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Share of the screen the panel covers. */
const SHEET_HEIGHT = '58%';

export function SettingsSheet({ title, isOpen, onClose, children }: { title: string; isOpen: boolean; onClose: () => void; children: ReactNode }) {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const openAllSettings = () => {
    onClose();
    router.push('/settings');
  };

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close reading settings" style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, glass(theme, true, true), softShadow, { paddingBottom: insets.bottom }]}>
          <View style={[styles.bar, { borderBottomColor: theme.border }]}>
            <Txt kind="label" style={styles.title}>
              {title}
            </Txt>
            <Button kind="quiet" label="All settings" onPress={openAllSettings} />
            <Button label="Done" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** The reading options as a floating panel. */
export function ReadingSettingsSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <SettingsSheet title="Reading settings" isOpen={isOpen} onClose={onClose}>
      <ReadingSettings />
    </SettingsSheet>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1 },
  sheet: {
    height: SHEET_HEIGHT,
    borderTopLeftRadius: Radius.large,
    borderTopRightRadius: Radius.large,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { flex: 1 },
  content: { paddingBottom: Spacing.five },
});
