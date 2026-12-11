/** Settings: the same options as Gurbani Searcher's preferences, grouped the same way. */
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GurbaniText } from '@/components/gurbani-text';
import { ChipRow, Labelled, ReadingSettings, SearchSettings } from '@/components/reading-settings';
import { Button, Card, ListRow, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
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

const SHARE_FORMATS = [
  { value: 'image', label: 'Image' },
  { value: 'text', label: 'Text' },
] as const satisfies readonly { value: ShareFormat; label: string }[];

export default function SettingsScreen() {
  const router = useRouter();
  const [settings, update] = useSettings();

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
});
