import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GurbaniText } from '@/components/gurbani-text';
import { Button, Card, Chip, Loading, Message, Txt } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listFavorites, listTags, setFavoriteNote, setFavoriteTags, type Favorite } from '@/lib/db/user';
import { pickAndImportFavorites, shareFavoritesBackup } from '@/lib/favorites-file';
import { SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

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
      Alert.alert('Could not save', errorMessage(error));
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
  const { user } = useAppData();
  const [tag, setTag] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  const data = useAsync(`favorites:${tag ?? ''}`, async () => {
    const [favorites, tags] = await Promise.all([listFavorites(user, tag ?? undefined), listTags(user)]);
    return { favorites, tags };
  });
  const { reload } = data;
  useFocusEffect(useCallback(() => reload(), [reload]));

  const exportBackup = () => shareFavoritesBackup(user).catch((e: unknown) => Alert.alert('Could not export', errorMessage(e)));
  const importBackup = async () => {
    try {
      const count = await pickAndImportFavorites(user);
      if (count !== null) Alert.alert('Imported', `${count} saved shabads imported.`);
      reload();
    } catch (error) {
      Alert.alert('Could not import', errorMessage(error));
    }
  };

  const body = () => {
    if (data.error) return <Message isError title="Could not load saved shabads" detail={data.error} />;
    if (!data.data) return <Loading />;
    if (data.data.favorites.length === 0) {
      return <Message title="Nothing saved yet" detail="Tap ♡ on a shabad to keep it here. Add notes and tags to organise them." />;
    }
    return (
      <FlatList
        data={data.data.favorites}
        keyExtractor={(f) => String(f.id)}
        contentContainerStyle={styles.list}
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
          Saved
        </Txt>
        <View style={styles.actions}>
          <Button kind="quiet" label="Export" onPress={exportBackup} />
          <Button kind="quiet" label="Import" onPress={importBackup} />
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
  card: { gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two },
  editor: { gap: Spacing.two, marginTop: Spacing.two },
  input: { borderWidth: 1, borderRadius: Radius.small, paddingHorizontal: Spacing.three, paddingVertical: 10, fontSize: 15 },
});
