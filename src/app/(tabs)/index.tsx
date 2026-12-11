/** Home: Gurbani Searcher's dashboard of tiles, with today's date and upcoming Gurpurabs. */
import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop, SectionTitle, Txt } from '@/components/ui';
import { glass, softShadow } from '@/constants/glass';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useBackup } from '@/hooks/use-backup';
import { useTheme } from '@/hooks/use-theme';
import { addDays, groupByDay, isoDate } from '@/lib/calendar';
import { eventsBetween } from '@/lib/db/content';
import type { SourceId } from '@/lib/db/types';
import { useAppData } from '@/providers/app-data';

const TILES = {
  sggs: require('../../../assets/images/tiles/sggs.png'),
  sunder_gutka: require('../../../assets/images/tiles/sunder_gutka.png'),
  sehaj_paath: require('../../../assets/images/tiles/sehaj_paath.png'),
  gazals: require('../../../assets/images/tiles/gazals.png'),
  vaaran: require('../../../assets/images/tiles/vaaran.png'),
  kabit: require('../../../assets/images/tiles/kabit.png'),
  rahitnama: require('../../../assets/images/tiles/rahitnama.png'),
  dasam: require('../../../assets/images/tiles/dasam.png'),
  zafarnama: require('../../../assets/images/tiles/zafarnama.png'),
  akal_ustat: require('../../../assets/images/tiles/akal_ustat.png'),
  ganjnama: require('../../../assets/images/tiles/ganjnama.png'),
  zindageenama: require('../../../assets/images/tiles/zindageenama.png'),
  tankhanama: require('../../../assets/images/tiles/tankhanama.png'),
  search: require('../../../assets/images/tiles/search.png'),
  favorites: require('../../../assets/images/tiles/favorites.png'),
  restore: require('../../../assets/images/tiles/restore.png'),
  backup: require('../../../assets/images/tiles/backup.png'),
  hukumnama: require('../../../assets/images/tiles/hukumnama.png'),
  kosh: require('../../../assets/images/tiles/kosh.png'),
  calendar: require('../../../assets/images/tiles/calendar.png'),
  live_kirtan: require('../../../assets/images/tiles/live_kirtan.png'),
  radio: require('../../../assets/images/tiles/radio.png'),
  local_audio: require('../../../assets/images/tiles/local_audio.png'),
  settings: require('../../../assets/images/tiles/settings.png'),
  compiled: require('../../../assets/images/tiles/compiled.png'),
  videos: require('../../../assets/images/tiles/videos.png'),
  help: require('../../../assets/images/tiles/help.png'),
} as const;

type TileIcon = keyof typeof TILES;

interface Tile {
  icon: TileIcon;
  label: string;
  onPress: () => void;
}

const UPCOMING_DAYS = 45;
const UPCOMING_COUNT = 3;
const GURBANI_VIDEOS_URL = 'https://www.youtube.com/results?search_query=gurbani+kirtan';

function labelHref(source: SourceId, kind: 'raag' | 'bani', name: string, title: string): Href {
  return { pathname: '/browse/label', params: { source, kind, name, title } };
}

function TileButton({ tile }: { tile: Tile }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tile.label}
      onPress={tile.onPress}
      style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.7 : 1 }]}>
      <View style={[styles.tileGlass, glass(theme), softShadow]}>
        <Image source={TILES[tile.icon]} style={styles.tileImage} contentFit="contain" />
      </View>
      <Txt style={styles.tileLabel} numberOfLines={2} color={theme.text}>
        {tile.label}
      </Txt>
    </Pressable>
  );
}

function TileGrid({ title, tiles }: { title: string; tiles: readonly Tile[] }) {
  return (
    <View>
      <SectionTitle>{title}</SectionTitle>
      <View style={styles.grid}>
        {tiles.map((tile) => (
          <TileButton key={tile.label} tile={tile} />
        ))}
      </View>
    </View>
  );
}

function formatShortDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function UpcomingEvents() {
  const theme = useTheme();
  const { content } = useAppData();
  const today = isoDate(new Date());
  const events = useAsync(`home-events:${today}`, async () =>
    groupByDay(await eventsBetween(content, today, isoDate(addDays(new Date(), UPCOMING_DAYS))), today),
  );
  const next = (events.data ?? []).flatMap((day) => day.events.map((e) => ({ key: `${day.date}-${e.id}`, date: day.date, summary: e.summary }))).slice(0, UPCOMING_COUNT);
  if (next.length === 0) return null;
  return (
    <View style={[styles.events, glass(theme, false, true), softShadow]}>
      <View style={styles.eventsHead}>
        <View style={[styles.dot, { backgroundColor: theme.accent }]} />
        <Txt kind="label">Upcoming</Txt>
      </View>
      {next.map((e) => (
        <View key={e.key} style={styles.eventRow}>
          <Txt style={styles.eventDay}>{formatShortDay(e.date)}</Txt>
          <Txt kind="caption" style={styles.eventText} numberOfLines={2}>
            {e.summary}
          </Txt>
        </View>
      ))}
    </View>
  );
}

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { backup, restore } = useBackup();
  const go = (href: Href) => () => router.push(href);
  const browse = (source: SourceId) => go({ pathname: '/browse/[source]', params: { source } });

  const gurbani: Tile[] = [
    { icon: 'sggs', label: 'Sri Guru Granth Sahib', onPress: browse('sggs') },
    { icon: 'sunder_gutka', label: 'Sunder Gutka', onPress: go('/gutka') },
    { icon: 'sehaj_paath', label: 'Sehaj Paath', onPress: go('/sehaj-paath') },
    { icon: 'dasam', label: 'Sri Dasam Granth', onPress: browse('dasamgranth') },
    { icon: 'akal_ustat', label: 'Akal Ustat', onPress: go(labelHref('dasamgranth', 'bani', 'ਅਕਾਲ ਉਸਤਤਿ', 'Akal Ustat')) },
    { icon: 'zafarnama', label: 'Zafarnama', onPress: go(labelHref('dasamgranth', 'bani', 'ਜ਼ਫ਼ਰਨਾਮਾ', 'Zafarnama')) },
    { icon: 'vaaran', label: 'Varan Bhai Gurdas Ji', onPress: browse('vaar') },
    { icon: 'kabit', label: 'Kabit Bhai Gurdas Ji', onPress: browse('kabitbhaigurdasji') },
    { icon: 'gazals', label: 'Gazals', onPress: go(labelHref('prosebhainandlalji', 'raag', 'ਗ਼ਜ਼ਲਾਂ', 'Gazals')) },
    { icon: 'ganjnama', label: 'Ganjnama', onPress: go(labelHref('prosebhainandlalji', 'raag', 'ਗੰਜਨਾਮਾ', 'Ganjnama')) },
    { icon: 'zindageenama', label: 'Zindageenama', onPress: go(labelHref('prosebhainandlalji', 'raag', 'ਜ਼ਿੰਦਗੀ ਨਾਮਾਂ', 'Zindageenama')) },
    { icon: 'rahitnama', label: 'Rahitnama', onPress: go(labelHref('prosebhainandlalji', 'raag', 'ਰਹਿਤ ਨਾਮਾ', 'Rahitnama')) },
    { icon: 'tankhanama', label: 'Tankhanama', onPress: go(labelHref('prosebhainandlalji', 'raag', 'ਤਨਖ਼ਾਹ ਨਾਮਾ', 'Tankhanama')) },
  ];
  const searchTiles: Tile[] = [
    { icon: 'search', label: 'Search Gurbani', onPress: go('/search') },
    { icon: 'favorites', label: 'Favorites', onPress: go('/favorites') },
    { icon: 'backup', label: 'Backup Data', onPress: backup },
    { icon: 'restore', label: 'Restore Data', onPress: restore },
  ];
  const daily: Tile[] = [
    { icon: 'hukumnama', label: 'Hukumnama', onPress: go('/hukumnama') },
    { icon: 'kosh', label: 'Shabad Kosh', onPress: go('/kosh') },
    { icon: 'calendar', label: 'Calendar', onPress: go('/calendar') },
    { icon: 'compiled', label: 'Compiled Hymns', onPress: go('/pothi') },
  ];
  const listen: Tile[] = [
    { icon: 'live_kirtan', label: 'Live Kirtan', onPress: go('/radio') },
    { icon: 'radio', label: 'Radio Stations', onPress: go('/radio') },
    { icon: 'local_audio', label: 'Local Audio Files', onPress: go('/local-audio') },
    { icon: 'videos', label: 'Gurbani Videos', onPress: () => void Linking.openURL(GURBANI_VIDEOS_URL) },
  ];
  const app: Tile[] = [
    { icon: 'settings', label: 'Settings', onPress: go('/settings') },
    { icon: 'help', label: 'Help', onPress: go('/help') },
  ];

  return (
    <View style={[styles.outer, { backgroundColor: theme.background }]}>
      <Backdrop />
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Txt kind="caption">Gurbani Khoj</Txt>
          <Txt style={styles.day}>{new Date().toLocaleDateString(undefined, { weekday: 'short' })}</Txt>
          <Txt style={[styles.day, { color: theme.textSecondary }]}>{new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</Txt>
        </View>
        <UpcomingEvents />
        <TileGrid title="Gurbani" tiles={gurbani} />
        <TileGrid title="Search and favorites" tiles={searchTiles} />
        <TileGrid title="Daily" tiles={daily} />
        <TileGrid title="Listen" tiles={listen} />
        <TileGrid title="App" tiles={app} />
        <Pressable accessibilityRole="link" onPress={go('/credits')} style={styles.credits}>
          <Txt kind="caption" color={theme.accent}>
            Credits: everyone whose work makes this possible ›
          </Txt>
        </Pressable>
      </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const TILE_GLASS = 68;

const styles = StyleSheet.create({
  outer: { flex: 1 },
  screen: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { paddingBottom: Spacing.five },
  header: { paddingHorizontal: Spacing.three + 4, paddingTop: Spacing.four },
  day: { fontSize: 44, lineHeight: 50, fontWeight: '300', letterSpacing: -1.2 },
  events: { marginHorizontal: Spacing.three, marginTop: Spacing.four, padding: Spacing.three + 4, borderRadius: Radius.large, gap: Spacing.two },
  eventsHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: 4 },
  eventRow: { flexDirection: 'row', gap: Spacing.three, alignItems: 'baseline' },
  eventDay: { width: 56, fontSize: 15, fontWeight: '500' },
  eventText: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.two },
  tile: { width: '25%', alignItems: 'center', paddingVertical: Spacing.two, paddingHorizontal: Spacing.one, gap: 6 },
  tileGlass: { width: TILE_GLASS, height: TILE_GLASS, borderRadius: Radius.large - 4, alignItems: 'center', justifyContent: 'center' },
  tileImage: { width: 42, height: 42 },
  tileLabel: { fontSize: 12, lineHeight: 15, textAlign: 'center' },
  credits: { padding: Spacing.three, alignItems: 'center' },
});
