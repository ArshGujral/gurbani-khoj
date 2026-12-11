import { useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { Button, Loading, Message, Screen, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { addDays, groupByDay, isoDate } from '@/lib/calendar';
import { eventsBetween } from '@/lib/db/content';
import { useAppData } from '@/providers/app-data';

const WINDOW_DAYS = 90;

function formatDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function CalendarScreen() {
  const theme = useTheme();
  const { content } = useAppData();
  const [offset, setOffset] = useState(0);
  const start = addDays(new Date(), offset);
  const fromIso = isoDate(start);
  const toIso = isoDate(addDays(start, WINDOW_DAYS - 1));

  const events = useAsync(`cal:${fromIso}`, async () => groupByDay(await eventsBetween(content, fromIso, toIso), fromIso));

  const nav = (
    <View style={styles.nav}>
      <Button kind="quiet" label="‹ Earlier" onPress={() => setOffset(offset - WINDOW_DAYS)} />
      <Button kind="quiet" label="Today" onPress={() => setOffset(0)} />
      <Button kind="quiet" label="Later ›" onPress={() => setOffset(offset + WINDOW_DAYS)} />
    </View>
  );

  const body = () => {
    if (events.error) return <Message isError title="Could not load the jantri" detail={events.error} />;
    if (!events.data) return <Loading />;
    if (events.data.length === 0) return <Message title="No events in these dates" />;
    return (
      <SectionList
        sections={events.data.map((g) => ({ title: g.date, data: g.events }))}
        keyExtractor={(e) => String(e.id)}
        renderSectionHeader={({ section }) => (
          <Txt kind="label" color={theme.accentText} style={[styles.day, { backgroundColor: theme.background }]}>
            {formatDay(section.title)}
          </Txt>
        )}
        renderItem={({ item }) => (
          <View style={[styles.event, { borderBottomColor: theme.border }]}>
            <Txt>{item.summary}</Txt>
            {item.description ? (
              <Txt kind="caption" numberOfLines={3}>
                {item.description}
              </Txt>
            ) : null}
            <Txt kind="caption">{item.calendar}</Txt>
          </View>
        )}
      />
    );
  };

  return (
    <Screen>
      {nav}
      <Txt kind="caption" style={styles.note}>
        Yearly gurpurabs are shown every year. Dated events (sangrand, puranmashi, Nanakshahi dates) are only available for the years the source calendars cover.
      </Txt>
      {body()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three },
  note: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  day: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.one },
  event: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 2, borderBottomWidth: StyleSheet.hairlineWidth },
});
