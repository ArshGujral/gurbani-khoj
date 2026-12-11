import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import { ListRow, Loading, Message, Screen } from '@/components/ui';
import { GurbaniFonts, Radius, Spacing } from '@/constants/theme';
import { useAsync, useDebounced } from '@/hooks/use-async';
import { useScript } from '@/hooks/use-script';
import { useTheme } from '@/hooks/use-theme';
import { searchKosh } from '@/lib/db/content';
import { useAppData } from '@/providers/app-data';

export default function KoshScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { content } = useAppData();
  const { text: inScript } = useScript();
  const [text, setText] = useState('');
  const query = useDebounced(text.trim(), 250);
  const matches = useAsync(query ? `kosh:${query}` : null, () => searchKosh(content, query));

  const body = () => {
    if (!query) return <Message title={inScript('ਗੁਰਬਾਣੀ ਕੋਸ਼')} detail="Type a word in Gurmukhi or the ASCII font scheme to see its meanings." />;
    if (matches.error) return <Message isError title="Could not search" detail={matches.error} />;
    if (!matches.data) return <Loading />;
    if (matches.data.length === 0) return <Message title="No words found" />;
    return (
      <FlatList
        data={matches.data}
        keyExtractor={(m) => String(m.word_id)}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <ListRow
            title={item.word}
            subtitle={item.roman ?? undefined}
            isGurmukhi
            onPress={() => router.push({ pathname: '/kosh/[id]', params: { id: String(item.word_id) } })}
          />
        )}
      />
    );
  };

  return (
    <Screen>
      <View style={styles.header}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={`e.g. ${inScript('ਅੰਮ੍ਰਿਤ')} or AMimRq`}
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Search the kosh"
          style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: theme.border, fontFamily: GurbaniFonts.gurmukhi }]}
        />
      </View>
      {body()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: Spacing.three },
  input: { borderWidth: 1, borderRadius: Radius.medium, paddingHorizontal: Spacing.three, paddingVertical: 12, fontSize: 20 },
});
