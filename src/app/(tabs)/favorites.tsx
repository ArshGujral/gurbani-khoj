import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GurbaniText } from '@/components/gurbani-text';
import { Button, Card, Chip, Loading, Message, Txt } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useBackup } from '@/hooks/use-backup';
import { useTheme } from '@/hooks/use-theme';
import { lineLabels } from '@/lib/db/content';
import { listFavorites, listTags, setFavoriteNote, setFavoriteTags, type Favorite } from '@/lib/db/user';
import type { FavoritesGroupBy } from '@/lib/settings';
import { SOURCE_NAMES } from '@/lib/sources';
import { notify } from '@/lib/dialogs';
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

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong';
}

function FavoriteEditor({ favorite, onDone }: { favorite: Favorite; onDone: () => void }) {
  const theme = useTheme();
  const { user } = useAppData();
  const [note, setNote] = useState(favorite.note);
  const [tags, setTags] = useState(favorite.tags.join(', '));

  const save = async () => {
    try {
      await setFavoriteNote(user, favorite.id, note);
      await setFavoriteTags(user, favorite.id, tags.split(','));
      onDone();
    } catch (error) {
      notify('Could not save', errorMessage(error));
    }
  };

  const inputStyle = [styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }];
  return (
    <View style={styles.editor}>
      <TextInput value={note} onChangeText={setNote} placeholder="Note" placeholderTextColor={theme.textSecondary} style={inputStyle} accessibilityLabel="Note" />
      <TextInput
        value={tags}
        onChangeText={setTags}
        placeholder="Tags, separated by commas"
        placeholderTextColor={theme.textSecondary}
        style={inputStyle}
        accessibilityLabel="Tags"
      />
      <Button label="Save" onPress={save} />
    </View>
  );
}

export default function FavoritesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { content, user, settings } = useAppData();
  const [tag, setTag] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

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
      return <Message title="Nothing saved yet" detail="Tap ♡ on a shabad to keep it here. Add notes and tags to organise them." />;
    }
    return (
      <SectionList
        sections={data.data.sections}
        keyExtractor={(f) => String(f.id)}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Txt kind="label" color={theme.accent} style={styles.group}>
              {section.title} ({section.data.length})
            </Txt>
          ) : null
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <GurbaniText line={item.gurmukhi} />
            <Txt kind="label" color={theme.accent}>
              {SOURCE_NAMES[item.source].short}
              {item.tags.length ? `  ·  ${item.tags.join(' · ')}` : ''}
            </Txt>
            {item.note ? <Txt kind="caption">{item.note}</Txt> : null}
            <View style={styles.actions}>
              <Button
                kind="quiet"
                label="Open"
                onPress={() => router.push({ pathname: '/shabad/[source]/[id]', params: { source: item.source, id: item.shabad_id, line: String(item.line_id) } })}
              />
              <Button kind="quiet" label={editingId === item.id ? 'Close' : 'Note & tags'} onPress={() => setEditingId(editingId === item.id ? null : item.id)} />
            </View>
            {editingId === item.id ? (
              <FavoriteEditor
                favorite={item}
                onDone={() => {
                  setEditingId(null);
                  reload();
                }}
              />
            ) : null}
          </Card>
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
          <Button kind="quiet" label="Backup" onPress={backup} />
          <Button kind="quiet" label="Restore" onPress={restore} />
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
  card: { gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two },
  editor: { gap: Spacing.two, marginTop: Spacing.two },
  input: { borderWidth: 1, borderRadius: Radius.small, paddingHorizontal: Spacing.three, paddingVertical: 10, fontSize: 15 },
});
