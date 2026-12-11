/** Settings: the same options as Gurbani Searcher's preferences, grouped the same way. */
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GurbaniText } from '@/components/gurbani-text';
import { ChipRow, Labelled, ReadingSettings, SearchSettings } from '@/components/reading-settings';
import { Button, Card, ListRow, Screen, SectionTitle, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useBackup } from '@/hooks/use-backup';
import { useSaveStatus } from '@/hooks/use-save-status';
import { useTheme } from '@/hooks/use-theme';
import type { SaveStatus } from '@/lib/db/save-status';
import { confirmAction } from '@/lib/dialogs';
import { DEFAULT_SETTINGS, type FavoritesGroupBy, type ShareFormat } from '@/lib/settings';
import { useSettings } from '@/providers/app-data';

const FAVORITE_FIELDS = [
  { value: 'shabad', label: 'Shabad' },
  { value: 'raag', label: 'Raag' },
  { value: 'author', label: 'Author' },
  { value: 'tag', label: 'Custom Tag' },
] as const satisfies readonly { value: FavoritesGroupBy; label: string }[];

const SAMPLE = 'ਰਸਨਾ ਜਪਤੀ ਤੂਹੀ ਤੂਹੀ ॥';

/** One line on how safely favorites and settings are kept on this device. */
function describeSaving({ failed, protection }: SaveStatus): { text: string; isWarning: boolean } {
  if (failed) {
    return { text: 'This browser is not saving your changes (its storage is full or blocked). Save a backup file now.', isWarning: true };
  }
  if (protection === 'kept') return { text: 'Saved on this device, and kept safe from automatic clearing.', isWarning: false };
  return {
    text: 'Saved on this device after every change. Save a backup file now and then: clearing the browser’s data, or removing the app from the Home Screen, deletes it.',
    isWarning: false,
  };
}

const SHARE_FORMATS = [
  { value: 'image', label: 'Image' },
  { value: 'text', label: 'Text' },
] as const satisfies readonly { value: ShareFormat; label: string }[];

export default function SettingsScreen() {
  const router = useRouter();
  const [settings, update] = useSettings();
  const { backup, restore } = useBackup();
  const saving = describeSaving(useSaveStatus());
  const theme = useTheme();

  const reset = async () => {
    if (!(await confirmAction('Reset settings?', 'All settings go back to their defaults. Favorites and history stay.', 'Reset'))) return;
    update({ ...DEFAULT_SETTINGS, sources: [...DEFAULT_SETTINGS.sources], translations: [...DEFAULT_SETTINGS.translations], baniOrder: [] });
  };

  return (
    <Screen scroll>
      <Card style={styles.preview}>
        <GurbaniText line={SAMPLE} />
      </Card>

      <ReadingSettings />

      <SearchSettings />

      <SectionTitle>Favorites and sharing</SectionTitle>
      <Labelled label="Favorites field (group saved shabads by)">
        <ChipRow options={FAVORITE_FIELDS} value={settings.favoritesGroupBy} onChange={(favoritesGroupBy) => update({ favoritesGroupBy })} />
      </Labelled>
      <Labelled label="Share format">
        <ChipRow options={SHARE_FORMATS} value={settings.shareFormat} onChange={(shareFormat) => update({ shareFormat })} />
      </Labelled>

      <SectionTitle>Your favorites and settings</SectionTitle>
      <View style={styles.status}>
        <Txt kind="caption" color={saving.isWarning ? theme.danger : undefined}>
          {saving.text}
        </Txt>
      </View>
      <ListRow title="Save a backup file" subtitle="Favorites, tags, compiled banis, Sehaj Paaths and settings" onPress={backup} />
      <ListRow title="Restore from a backup file" subtitle="Adds the saved shabads and brings the settings back" onPress={restore} />

      <SectionTitle>Sunder Gutka</SectionTitle>
      <ListRow title="Customize bani order" subtitle="Move banis up or down on the Nitnem tab" onPress={() => router.push({ pathname: '/gutka', params: { edit: '1' } })} />

      <SectionTitle>About</SectionTitle>
      <ListRow title="Help" onPress={() => router.push('/help')} />
      <ListRow title="Credits" subtitle="Surinder Pal Singh (Gurbani Searcher) and every data source" onPress={() => router.push('/credits')} />

      <View style={styles.padded}>
        <Button kind="quiet" label="Reset to defaults" onPress={reset} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { margin: Spacing.three },
  padded: { padding: Spacing.three },
  status: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
