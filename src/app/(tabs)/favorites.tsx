import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GurbaniText } from '@/components/gurbani-text';
import { Button, Card, Chip, Loading, Message, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useAsync } from '@/hooks/use-async';
import { useBackup } from '@/hooks/use-backup';
import { useScript } from '@/hooks/use-script';
import { useTheme } from '@/hooks/use-theme';
import { lineLabels } from '@/lib/db/content';
import { listFavorites, listTags, type Favorite } from '@/lib/db/user';
import type { FavoritesGroupBy } from '@/lib/settings';
import { SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

interface FavoriteSection {
  title: string;
  data: Favorite[];
}

const NO_LABEL = 'Other';

/** Groups saved shabads by the Favorites Field setting: none (one list), raag, author or tag. */
function groupFavorites(
  favorites: readonly Favorite[],
  groupBy: FavoritesGroupBy,
  labels: readonly { id: number; raag: string | null; author: string | null }[],
): FavoriteSection[] {
  if (groupBy === 'shabad') return [{ title: '', data: [...favorites] }];
  const byLine = new Map(labels.map((l) => [l.id, l]));
  const groups = new Map<string, Favorite[]>();
  for (const fav of favorites) {
    const keys =
      groupBy === 'tag'
        ? fav.tags.length > 0
          ? fav.tags
          : [NO_LABEL]
        : [(groupBy === 'raag' ? byLine.get(fav.line_id)?.raag : byLine.get(fav.line_id)?.author) ?? NO_LABEL];
    for (const key of keys) groups.set(key, [...(groups.get(key) ?? []), fav]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === NO_LABEL ? 1 : b === NO_LABEL ? -1 : a.localeCompare(b)))
    .map(([title, data]) => ({ title, data }));
}

export default function FavoritesScreen() {
  const theme = useTheme();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const { content, user, settings } = useAppData();
  const { text: inScript } = useScript();
  const [tag, setTag] = useState<string | null>(null);

  const groupBy = settings.favoritesGroupBy;
  const data = useAsync(`favorites:${tag ?? ''}:${groupBy}`, async () => {
    const [favorites, tags] = await Promise.all([listFavorites(user, tag ?? undefined), listTags(user)]);
    const labels = groupBy === 'raag' || groupBy === 'author' ? await lineLabels(content, favorites.map((f) => f.line_id)) : [];
    return { favorites, tags, sections: groupFavorites(favorites, groupBy, labels) };
  });
  const { reload } = data;
  useFocusEffect(useCallback(() => reload(), [reload]));

  const { backup, restore } = useBackup(reload);

  const body = () => {
    if (data.error) return <Message isError title="Could not load saved shabads" detail={data.error} />;
    if (!data.data) return <Loading />;
    if (data.data.favorites.length === 0) {
      return <Message title="Nothing saved yet" detail="Tap ♡ on a shabad to keep it here." />;
    }
    return (
      <SectionList
        sections={data.data.sections}
        keyExtractor={(f) => String(f.id)}
        contentContainerStyle={[styles.list, { paddingBottom: Spacing.three + tabBarSpace }]}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Txt kind="label" color={theme.accentText} style={styles.group}>
              {inScript(section.title)} ({section.data.length})
            </Txt>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open shabad"
            onPress={() => router.push({ pathname: '/shabad/[source]/[id]', params: { source: item.source, id: item.shabad_id, line: String(item.line_id) } })}
            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
            <Card style={styles.card}>
              <GurbaniText line={item.gurmukhi} />
              <Txt kind="label" color={theme.accentText}>
                {SOURCE_NAMES[item.source].short}
                {item.tags.length ? `  ·  ${item.tags.join(' · ')}` : ''}
              </Txt>
            </Card>
          </Pressable>
        )}
      />
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Txt kind="title" style={styles.title}>
          Favorites
        </Txt>
        <View style={styles.actions}>
          <Button kind="quiet" isSmall label="Backup" onPress={backup} />
          <Button kind="quiet" isSmall label="Restore" onPress={restore} />
        </View>
      </View>
      {data.data && (tag !== null || data.data.tags.length > 0) ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags}>
          <Chip label="All" isSelected={tag === null} onPress={() => setTag(null)} />
          {data.data.tags.map((t) => (
            <Chip key={t.name} label={`${t.name} (${t.count})`} isSelected={tag === t.name} onPress={() => setTag(t.name)} />
          ))}
        </ScrollView>
      ) : null}
      {body()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  title: { fontSize: 30, lineHeight: 36 },
  tags: { gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  list: { padding: Spacing.three, gap: Spacing.three },
  group: { paddingTop: Spacing.two },
  card: { gap: Spacing.one },
  actions: { flexDirection: 'row', gap: Spacing.two },
});
