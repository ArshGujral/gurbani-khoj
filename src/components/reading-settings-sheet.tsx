/**
 * Floating reading settings: a panel over the lower part of a reading screen. The Gurbani above
 * stays visible, so every change shows at once.
 */
import { useRouter } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReadingSettings } from '@/components/reading-settings';
import { Button, Txt } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Share of the screen the panel covers. */
const SHEET_HEIGHT = '58%';

export function ReadingSettingsSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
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
        <View style={[styles.sheet, { backgroundColor: theme.backgroundElement, borderColor: theme.border, paddingBottom: insets.bottom }]}>
          <View style={[styles.bar, { borderBottomColor: theme.border }]}>
            <Txt kind="label" style={styles.title}>
              Reading settings
            </Txt>
            <Button kind="quiet" label="All settings" onPress={openAllSettings} />
            <Button label="Done" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.content}>
            <ReadingSettings />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1 },
  sheet: {
    height: SHEET_HEIGHT,
    borderTopLeftRadius: Radius.medium,
    borderTopRightRadius: Radius.medium,
    borderWidth: StyleSheet.hairlineWidth,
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
