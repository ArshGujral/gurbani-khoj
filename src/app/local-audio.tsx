/** Local Audio Files: play kirtan or katha recordings kept on this phone. Nothing is uploaded. */
import * as DocumentPicker from 'expo-document-picker';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Button, Card, ListRow, Message, Screen, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { notify } from '@/lib/dialogs';

interface Track {
  name: string;
  uri: string;
}

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function LocalAudioScreen() {
  const theme = useTheme();
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [current, setCurrent] = useState<number | null>(null);

  const pick = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*', multiple: true, copyToCacheDirectory: false });
      if (result.canceled) return;
      setTracks((old) => [...old, ...result.assets.map((a) => ({ name: a.name, uri: a.uri }))]);
    } catch (e) {
      notify('Could not open the files', e instanceof Error ? e.message : String(e));
    }
  };

  const play = (index: number) => {
    const track = tracks[index];
    if (!track) return;
    player.replace({ uri: track.uri });
    player.play();
    setCurrent(index);
  };

  const nowPlaying = current === null ? null : tracks[current];

  return (
    <Screen>
      <View style={styles.top}>
        <Txt kind="caption" style={styles.grow}>
          Choose recordings from this phone. They play here and are never uploaded.
        </Txt>
        <Button label="Add files" onPress={pick} />
      </View>
      {nowPlaying ? (
        <Card style={styles.player}>
          <Txt kind="label" numberOfLines={1}>
            {nowPlaying.name}
          </Txt>
          <Txt kind="caption">
            {formatTime(status.currentTime)} / {formatTime(status.duration)}
          </Txt>
          <View style={styles.row}>
            <Button kind="quiet" label="‹ Prev" onPress={() => play((current ?? 0) - 1)} />
            <Button label={status.playing ? 'Pause' : 'Play'} onPress={() => (status.playing ? player.pause() : player.play())} />
            <Button kind="quiet" label="Next ›" onPress={() => play((current ?? 0) + 1)} />
          </View>
        </Card>
      ) : null}
      {tracks.length === 0 ? (
        <Message title="No files chosen" detail="Tap Add files to pick audio from your phone." />
      ) : (
        <FlatList
          data={tracks}
          keyExtractor={(t, i) => `${i}:${t.uri}`}
          renderItem={({ item, index }) => (
            <ListRow title={item.name} onPress={() => play(index)} right={index === current ? <Txt color={theme.accentText}>♪</Txt> : undefined} />
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three },
  grow: { flex: 1 },
  player: { marginHorizontal: Spacing.three, marginBottom: Spacing.three, gap: Spacing.one },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
