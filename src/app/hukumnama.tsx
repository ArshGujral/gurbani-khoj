/** Hukumnama: today's Hukamnama from Sri Darbar Sahib, shown from the app's own Gurbani database. */
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GurbaniText, ShabadLineView } from '@/components/gurbani-text';
import { Reader } from '@/components/reader';
import { Button, Loading, Message, Screen, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { findSggsShabad, getShabad, type ShabadLine } from '@/lib/db/content';
import { fetchHukamnama, type HukamnamaShabad } from '@/lib/hukamnama';
import { useAppData } from '@/providers/app-data';

interface Loaded {
  date: string;
  ang: number;
  shabadId: string | null;
  lines: ShabadLine[];
  /** BaniDB's own text, used only when the shabad cannot be matched in the local database. */
  remote: HukamnamaShabad;
}

export default function HukumnamaScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { content } = useAppData();
  const today = new Date().toDateString();

  const hukam = useAsync(`hukamnama:${today}`, async (): Promise<Loaded> => {
    const { date, shabads } = await fetchHukamnama();
    const first = shabads[0];
    const firstVerse = first.verses.find((v) => v.trim()) ?? '';
    const match = await findSggsShabad(content, first.ang, firstVerse);
    const lines = match ? await getShabad(content, 'sggs', match.shabadId) : [];
    return { date, ang: first.ang, shabadId: match?.shabadId ?? null, lines, remote: first };
  });

  if (hukam.error) {
    return (
      <View style={styles.fill}>
        <Message isError title="Could not get today's Hukamnama" detail={hukam.error} />
        <View style={styles.center}>
          <Button label="Try again" onPress={hukam.reload} />
        </View>
      </View>
    );
  }
  if (!hukam.data) return <Loading />;
  const { date, ang, shabadId, lines, remote } = hukam.data;

  const header = (
    <View style={[styles.header, { borderBottomColor: theme.border }]}>
      <Txt kind="title" style={styles.title}>
        Hukamnama Sahib
      </Txt>
      <Txt kind="label" color={theme.accentText}>
        Sri Darbar Sahib, Amritsar · {date} · Ang {ang}
      </Txt>
    </View>
  );
  const footer = (
    <View style={styles.footer}>
      {shabadId ? (
        <Button kind="quiet" label="Open shabad" onPress={() => router.push({ pathname: '/shabad/[source]/[id]', params: { source: 'sggs', id: shabadId } })} />
      ) : null}
      <Button kind="quiet" label={`Ang ${ang}`} onPress={() => router.push({ pathname: '/ang/[source]/[ang]', params: { source: 'sggs', ang: String(ang) } })} />
    </View>
  );

  if (lines.length > 0) {
    return (
      <Screen>
        <Reader lines={lines} header={header} footer={footer} renderLine={(line) => <ShabadLineView line={line} isHighlighted={false} />} />
      </Screen>
    );
  }
  const remoteLines = remote.verses.map((gurmukhi, i) => ({ id: i, gurmukhi, english: remote.english[i] }));
  return (
    <Screen>
      <Reader
        lines={remoteLines}
        header={header}
        footer={footer}
        renderLine={(line) => (
          <View style={styles.line}>
            <GurbaniText line={line.gurmukhi} followsAlignment />
            {line.english ? (
              <Txt kind="caption" color={theme.translationEnglish}>
                {line.english}
              </Txt>
            ) : null}
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center' },
  header: { padding: Spacing.three, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 26, lineHeight: 32 },
  line: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 4 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three, paddingBottom: Spacing.six },
});
