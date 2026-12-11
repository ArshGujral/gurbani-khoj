import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card, Loading, Message, Screen, SectionTitle, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { getKoshEntry } from '@/lib/db/content';
import { useAppData } from '@/providers/app-data';

export default function KoshEntryScreen() {
  const theme = useTheme();
  const { content } = useAppData();
  const { id } = useLocalSearchParams<{ id: string }>();
  const wordId = Number.parseInt(id, 10);
  const entry = useAsync(Number.isInteger(wordId) ? `kosh-entry:${wordId}` : null, () => getKoshEntry(content, wordId));

  if (!Number.isInteger(wordId)) return <Message isError title="Unknown word" />;
  if (entry.error) return <Message isError title="Could not load word" detail={entry.error} />;
  if (entry.isLoading) return <Loading />;
  if (!entry.data) return <Message title="Word not found" />;
  const word = entry.data;

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: word.roman ?? 'Meaning' }} />
      <View style={styles.head}>
        <Txt kind="gurmukhi" style={styles.word}>
          {word.word}
        </Txt>
        {word.roman ? <Txt kind="caption">{word.roman}</Txt> : null}
        {word.englishMeaning ? <Txt>{word.englishMeaning}</Txt> : null}
      </View>
      {word.meanings.map((meaning, i) => (
        <View key={`m${i}`}>
          <SectionTitle>{`Meaning ${i + 1}`}</SectionTitle>
          <Card style={styles.card}>
            <Txt kind="gurmukhi" color={theme.text} style={styles.meaning}>
              {meaning.meaning}
            </Txt>
            {meaning.examples.map((ex, j) => (
              <View key={`e${j}`} style={[styles.example, { borderLeftColor: theme.accent }]}>
                <Txt kind="gurmukhi">{ex.line}</Txt>
                {ex.reference ? <Txt kind="caption">{ex.reference}</Txt> : null}
              </View>
            ))}
          </Card>
        </View>
      ))}
      {word.alternateForms.length > 0 ? (
        <>
          <SectionTitle>Other forms</SectionTitle>
          <Txt kind="gurmukhi" style={styles.forms}>
            {word.alternateForms.join('  ·  ')}
          </Txt>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  meaning: { fontSize: 17, lineHeight: 27 },
  head: { padding: Spacing.three, gap: Spacing.one },
  word: { fontSize: 34, lineHeight: 52 },
  card: { marginHorizontal: Spacing.three, gap: Spacing.three },
  example: { borderLeftWidth: 3, paddingLeft: Spacing.three },
  forms: { paddingHorizontal: Spacing.three },
});
