/** Reading one Sehaj Paath: the current ang, with buttons that move the paath forward or back. */
import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ShabadLineView } from '@/components/gurbani-text';
import { KeepAwake } from '@/components/keep-awake';
import { Reader } from '@/components/reader';
import { Button, Loading, Message, Screen, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { getAng } from '@/lib/db/content';
import { getSehajPaath, LAST_SGGS_ANG, setSehajPaathAng } from '@/lib/db/sehaj-paath';
import { askText, notify } from '@/lib/dialogs';
import { useAppData } from '@/providers/app-data';

export default function SehajPaathReader() {
  const theme = useTheme();
  const { content, user, settings } = useAppData();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number.parseInt(params.id, 10);

  const paath = useAsync(Number.isInteger(id) ? `sehaj-read:${id}` : null, async () => {
    const found = await getSehajPaath(user, id);
    if (!found) return null;
    return { paath: found, lines: await getAng(content, 'sggs', found.current_ang) };
  });

  if (!Number.isInteger(id)) return <Message isError title="Unknown Sehaj Paath" />;
  if (paath.error) return <Message isError title="Could not load the Sehaj Paath" detail={paath.error} />;
  if (paath.data === undefined) return <Loading />;
  if (paath.data === null) return <Message title="This Sehaj Paath was deleted" />;
  const { paath: current, lines } = paath.data;

  const moveTo = (ang: number) => {
    setSehajPaathAng(user, id, ang).then(paath.reload, (e: unknown) => notify('Could not save your place', String(e)));
  };
  const jump = async () => {
    const answer = await askText('Go to ang', `Ang 1 to ${LAST_SGGS_ANG}`, String(current.current_ang));
    if (answer === null) return;
    const ang = Number.parseInt(answer, 10);
    if (Number.isInteger(ang)) moveTo(ang);
  };

  const nav = (
    <View style={styles.nav}>
      <Button kind="quiet" label="‹ Back" onPress={() => moveTo(current.current_ang - 1)} />
      <Button kind="quiet" label={`Ang ${current.current_ang}`} onPress={jump} />
      <Button label={current.current_ang >= LAST_SGGS_ANG ? 'Completed' : 'Next ang ›'} onPress={() => moveTo(current.current_ang + 1)} />
    </View>
  );

  return (
    <Screen>
      {settings.keepScreenOn ? <KeepAwake /> : null}
      <Stack.Screen options={{ title: current.name }} />
      <Reader
        key={current.current_ang}
        lines={lines}
        renderLine={(line) => <ShabadLineView line={line} isHighlighted={false} />}
        header={
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <Txt kind="label" color={theme.accentText}>
              Sehaj Paath · Ang {current.current_ang} of {LAST_SGGS_ANG}
              {current.completed_at ? ' · Completed' : ''}
            </Txt>
            {nav}
          </View>
        }
        footer={nav}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: Spacing.three, paddingHorizontal: Spacing.three, borderBottomWidth: StyleSheet.hairlineWidth },
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.three, paddingHorizontal: Spacing.one, gap: Spacing.two },
});
