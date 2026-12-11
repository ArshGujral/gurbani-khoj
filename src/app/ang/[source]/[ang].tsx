import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ShabadLineView } from '@/components/gurbani-text';
import { KeepAwake } from '@/components/keep-awake';
import { Reader } from '@/components/reader';
import { Button, Loading, Message, Screen, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { getAng, getAngRange } from '@/lib/db/content';
import { isSourceId, SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

export default function AngScreen() {
  const router = useRouter();
  const { content, settings } = useAppData();
  const params = useLocalSearchParams<{ source: string; ang: string }>();
  const source = isSourceId(params.source) ? params.source : null;
  const ang = Number.parseInt(params.ang, 10);
  const isValid = source !== null && Number.isInteger(ang);

  const page = useAsync(isValid ? `${source}:${ang}` : null, async () => {
    const [lines, range] = await Promise.all([getAng(content, source ?? 'sggs', ang), getAngRange(content, source ?? 'sggs')]);
    return { lines, range };
  });

  if (!isValid || !source) return <Message isError title="Unknown page" />;
  if (page.error) return <Message isError title="Could not load page" detail={page.error} />;
  if (!page.data) return <Loading />;
  if (page.data.lines.length === 0) return <Message title="Nothing on this page" />;

  const { lines, range } = page.data;
  const title = `${SOURCE_NAMES[source].pageWord} ${ang}`;
  const goTo = (next: number) => router.replace({ pathname: '/ang/[source]/[ang]', params: { source, ang: String(next) } });

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      {settings.keepScreenOn ? <KeepAwake /> : null}
      <Reader
        lines={lines}
        renderLine={(line) => <ShabadLineView line={line} isHighlighted={false} />}
        header={
          <Txt kind="label" style={styles.header}>
            {SOURCE_NAMES[source].full} · {title} of {range.last}
          </Txt>
        }
        footer={
          <View style={styles.footer}>
            {ang > range.first ? <Button kind="quiet" label={`‹ ${ang - 1}`} onPress={() => goTo(ang - 1)} /> : <View />}
            {ang < range.last ? <Button kind="quiet" label={`${ang + 1} ›`} onPress={() => goTo(ang + 1)} /> : <View />}
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: Spacing.three },
  footer: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three },
});
