import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import { Button, ListRow, Loading, Message, Screen, Segmented, Txt } from '@/components/ui';
import { glass } from '@/constants/glass';
import { Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { getAngRange, listLabels } from '@/lib/db/content';
import { isSourceId, SOURCE_NAMES } from '@/lib/sources';
import type { SourceId } from '@/lib/db/types';
import { useAppData } from '@/providers/app-data';

type Kind = 'raag' | 'author' | 'bani';

const KINDS = [
  { value: 'raag', label: 'Raag' },
  { value: 'author', label: 'Writer' },
  { value: 'bani', label: 'Bani' },
] as const satisfies readonly { value: Kind; label: string }[];

/** A number box that opens the ang (or page) typed into it, within the granth's range. */
function GoToAng({ source }: { source: SourceId }) {
  const router = useRouter();
  const theme = useTheme();
  const { content } = useAppData();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const range = useAsync(`range:${source}`, () => getAngRange(content, source));
  const word = SOURCE_NAMES[source].pageWord;
  const span = range.data ? `${range.data.first}–${range.data.last}` : '';

  const open = () => {
    const ang = Number.parseInt(text, 10);
    if (!Number.isInteger(ang)) return setError(`Type a ${word.toLowerCase()} number`);
    if (range.data && (ang < range.data.first || ang > range.data.last)) return setError(`${word} must be ${span}`);
    setError(null);
    router.push({ pathname: '/ang/[source]/[ang]', params: { source, ang: String(ang) } });
  };

  return (
    <View style={styles.goTo}>
      <View style={styles.goToRow}>
        <TextInput
          value={text}
          onChangeText={(next) => {
            setText(next.replace(/\D/g, '').slice(0, 5));
            setError(null);
          }}
          onSubmitEditing={open}
          placeholder={span ? `Go to ${word.toLowerCase()} (${span})` : `Go to ${word.toLowerCase()}`}
          placeholderTextColor={theme.textSecondary}
          inputMode="numeric"
          keyboardType="number-pad"
          returnKeyType="go"
          enterKeyHint="go"
          accessibilityLabel={`${word} number to open`}
          style={[styles.goToInput, glass(theme), { color: theme.text }]}
        />
        <Button label="Open" onPress={open} />
      </View>
      {error ? (
        <Txt kind="caption" color={theme.danger} style={styles.goToError}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

export default function BrowseScreen() {
  const router = useRouter();
  const { content } = useAppData();
  const params = useLocalSearchParams<{ source: string }>();
  const source = isSourceId(params.source) ? params.source : null;
  const [kind, setKind] = useState<Kind>('raag');
  const labels = useAsync(source ? `labels:${source}:${kind}` : null, () => listLabels(content, source ?? 'sggs', kind));

  if (!source) return <Message isError title="Unknown granth" />;

  const body = () => {
    if (labels.error) return <Message isError title="Could not load" detail={labels.error} />;
    if (!labels.data) return <Loading />;
    if (labels.data.length === 0) return <Message title="Nothing to browse here" detail="Try another tab, or read page by page." />;
    return (
      <FlatList
        data={labels.data}
        keyExtractor={(l) => String(l.id)}
        renderItem={({ item }) => (
          <ListRow
            title={item.text}
            subtitle={`${item.lines} lines`}
            isGurmukhi
            onPress={() => router.push({ pathname: '/browse/label', params: { source, kind, id: String(item.id), title: item.text } })}
          />
        )}
      />
    );
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: SOURCE_NAMES[source].short }} />
      <View style={styles.header}>
        <Segmented options={KINDS} value={kind} onChange={setKind} />
        <GoToAng source={source} />
        <Button
          kind="quiet"
          label={`Read from ${SOURCE_NAMES[source].pageWord.toLowerCase()} 1`}
          onPress={() => router.push({ pathname: '/ang/[source]/[ang]', params: { source, ang: '1' } })}
        />
      </View>
      {body()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: Spacing.three, gap: Spacing.two },
  goTo: { gap: Spacing.one },
  goToRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  goToInput: { flex: 1, minWidth: 0, minHeight: 48, borderRadius: Radius.pill, paddingHorizontal: Spacing.four, fontSize: 17 },
  goToError: { paddingHorizontal: Spacing.four },
});
