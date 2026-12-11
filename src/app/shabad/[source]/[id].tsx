import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ShabadLineView, useGurbaniFonts } from '@/components/gurbani-text';
import { KeepAwake } from '@/components/keep-awake';
import { Reader } from '@/components/reader';
import { ActionIcon } from '@/components/tile-icon';
import { Button, Loading, Message, Screen, Txt } from '@/components/ui';
import { glass } from '@/constants/glass';
import { GurbaniFonts, Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useScript } from '@/hooks/use-script';
import { useTheme } from '@/hooks/use-theme';
import { getShabad, type ShabadLine } from '@/lib/db/content';
import { addFavorite, isFavorite, recordShabadView, removeFavorite } from '@/lib/db/user';
import { notify } from '@/lib/dialogs';
import { plainLine } from '@/lib/gurmukhi/display';
import { onkarCode } from '@/lib/gurmukhi/font-codes';
import { unicodeToAscii } from '@/lib/gurmukhi/unicode-to-ascii';
import { shareShabad } from '@/lib/share-shabad';
import { isSourceId, SOURCE_NAMES } from '@/lib/sources';
import { useAppData } from '@/providers/app-data';

function headerLine(first: ShabadLine, inScript: (gurmukhi: string) => string): string {
  return [first.raag && inScript(first.raag), first.author && inScript(first.author), `${SOURCE_NAMES[first.source].pageWord} ${first.ang}`].filter(Boolean).join(' · ');
}

export default function ShabadScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { content, user, settings } = useAppData();
  const { text: inScript } = useScript();
  const params = useLocalSearchParams<{ source: string; id: string; line?: string }>();
  const source = isSourceId(params.source) ? params.source : null;
  const highlightId = params.line ? Number(params.line) : null;
  const [isSaved, setIsSaved] = useState(false);
  const fonts = useGurbaniFonts();

  const shabad = useAsync(source ? `${source}:${params.id}` : null, () => getShabad(content, source ?? 'sggs', params.id));
  const lines = shabad.data ?? [];
  const first = lines[0];
  const focusLine = lines.find((l) => l.id === highlightId) ?? first;

  useEffect(() => {
    if (!source || !focusLine) return;
    const entry = { source, shabadId: params.id, lineId: focusLine.id, gurmukhi: focusLine.gurmukhi };
    recordShabadView(user, entry).catch(() => undefined);
    isFavorite(user, source, params.id).then(setIsSaved, () => undefined);
  }, [user, source, params.id, focusLine]);

  if (!source) return <Message isError title="Unknown granth" />;
  if (shabad.error) return <Message isError title="Could not load shabad" detail={shabad.error} />;
  if (!first || !focusLine) return shabad.isLoading ? <Loading /> : <Message title="Shabad not found" />;

  const toggleSaved = async () => {
    if (isSaved) await removeFavorite(user, source, params.id);
    else await addFavorite(user, { source, shabadId: params.id, lineId: focusLine.id, gurmukhi: focusLine.gurmukhi });
    setIsSaved(!isSaved);
  };

  const textColour = (isHindi: boolean): string => (isHindi ? theme.hindi : theme.gurbani);

  const share = () => {
    const isHindi = settings.shabadLanguage === 'hindi';
    const options = { hindiScript: isHindi, larivaar: settings.larivaar };
    const shown = lines.map((l) => plainLine(l.gurmukhi, options));
    const fontLines = lines.map((l) => unicodeToAscii(plainLine(l.gurmukhi, { hindiScript: false, larivaar: settings.larivaar }), { onkar: onkarCode(fonts.gurmukhi) }));
    shareShabad(
      {
        lines: shown,
        fontLines,
        fontFamily: isHindi ? null : fonts.gurmukhi,
        unicodeFamily: isHindi ? GurbaniFonts.devanagari : GurbaniFonts.gurmukhi,
        caption: headerLine(first, inScript),
        colors: { background: theme.background, text: textColour(isHindi), caption: theme.textSecondary },
      },
      settings.shareFormat === 'image',
    ).then(
      (outcome) => {
        if (outcome === 'copied') notify('Copied', 'The shabad is copied; paste it where you like.');
        if (outcome === 'saved') notify('Saved', 'The picture of the shabad is in your downloads.');
      },
      (e: unknown) => {
        if (e instanceof Error && e.name === 'AbortError') return;
        notify('Could not share', e instanceof Error ? e.message : String(e));
      },
    );
  };

  const addToPothi = () =>
    router.push({ pathname: '/pothi/add', params: { source, id: params.id, line: String(focusLine.id), gurmukhi: focusLine.gurmukhi } });

  const goToShabad = (shabadId: string | null) => {
    if (shabadId) router.replace({ pathname: '/shabad/[source]/[id]', params: { source, id: shabadId } });
  };

  return (
    <Screen>
      {settings.keepScreenOn ? <KeepAwake /> : null}
      <Stack.Screen
        options={{
          title: SOURCE_NAMES[source].short,
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Share shabad" onPress={share} hitSlop={4} style={({ pressed }) => [styles.headerButton, glass(theme), pressed && styles.pressed]}>
                <ActionIcon name="share" />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Add to compiled hymns" onPress={addToPothi} hitSlop={4} style={({ pressed }) => [styles.headerButton, glass(theme), pressed && styles.pressed]}>
                <ActionIcon name="add" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isSaved ? 'Remove from favourites' : 'Add to favourites'}
                accessibilityState={{ selected: isSaved }}
                onPress={toggleSaved}
                hitSlop={4}
                style={({ pressed }) => [styles.headerButton, glass(theme), isSaved && { backgroundColor: theme.accentSoft, borderColor: theme.accent }, pressed && styles.pressed]}>
                <ActionIcon name="heart" isFilled={isSaved} size={24} />
              </Pressable>
            </View>
          ),
        }}
      />
      <Reader
        lines={lines}
        highlightId={highlightId}
        renderLine={(line, isHighlighted) => <ShabadLineView line={line} isHighlighted={isHighlighted} />}
        header={
          <View style={[styles.meta, { borderBottomColor: theme.border }]}>
            <Txt kind="label" color={theme.accentText}>
              {headerLine(first, inScript)}
            </Txt>
            {first.bani ? <Txt kind="caption">{first.bani}</Txt> : null}
          </View>
        }
        footer={
          <View style={styles.footer}>
            <Button kind="quiet" label="‹ Previous" onPress={() => goToShabad(first.prev_shabad_id)} />
            <Button
              kind="quiet"
              label={`${SOURCE_NAMES[source].pageWord} ${first.ang}`}
              onPress={() => router.push({ pathname: '/ang/[source]/[ang]', params: { source, ang: String(first.ang) } })}
            />
            <Button kind="quiet" label="Next ›" onPress={() => goToShabad(first.next_shabad_id)} />
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center', paddingRight: Spacing.two },
  headerButton: { width: 42, height: 42, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6, transform: [{ scale: 0.94 }] },
  meta: { padding: Spacing.three, gap: 2, borderBottomWidth: StyleSheet.hairlineWidth },
  footer: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three, gap: Spacing.two },
});
