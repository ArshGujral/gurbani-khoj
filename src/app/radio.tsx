import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Button, Card, ListRow, Loading, Message, Screen, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listRadioChannels, type RadioChannel } from '@/lib/db/content';
import { useAppData } from '@/providers/app-data';

interface NowPlaying {
  channel: RadioChannel;
  streamIndex: number;
}

export default function RadioScreen() {
  const theme = useTheme();
  const { content } = useAppData();
  const channels = useAsync('radio', () => listRadioChannels(content));
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => undefined);
    return () => player.setActiveForLockScreen(false);
  }, [player]);

  const play = (channel: RadioChannel, streamIndex = 0) => {
    const stream = channel.streams[streamIndex];
    if (!stream) return;
    player.replace({ uri: stream.url });
    player.play();
    player.setActiveForLockScreen(true, { title: channel.name, artist: 'Live Kirtan' });
    setNowPlaying({ channel, streamIndex });
  };

  const stop = () => {
    player.pause();
    player.setActiveForLockScreen(false);
    setNowPlaying(null);
  };

  const tryNextStream = () => {
    if (!nowPlaying) return;
    const next = (nowPlaying.streamIndex + 1) % nowPlaying.channel.streams.length;
    play(nowPlaying.channel, next);
  };

  if (channels.error) return <Message isError title="Could not load channels" detail={channels.error} />;
  if (!channels.data) return <Loading />;

  const stateText = status.isBuffering ? 'Connecting…' : status.playing ? 'Playing' : 'Paused';

  return (
    <Screen>
      {nowPlaying ? (
        <Card style={styles.player}>
          <Txt kind="label" color={theme.accentText}>
            {stateText}
          </Txt>
          <Txt kind="title">{nowPlaying.channel.name}</Txt>
          <Txt kind="caption">{`Stream ${nowPlaying.streamIndex + 1} of ${nowPlaying.channel.streams.length} · ${nowPlaying.channel.streams[nowPlaying.streamIndex].bitrate}`}</Txt>
          <View style={styles.controls}>
            <Button label={status.playing ? 'Pause' : 'Play'} onPress={() => (status.playing ? player.pause() : player.play())} />
            {nowPlaying.channel.streams.length > 1 ? <Button kind="quiet" label="Other stream" onPress={tryNextStream} /> : null}
            <Button kind="quiet" label="Stop" onPress={stop} />
          </View>
        </Card>
      ) : null}
      <FlatList
        data={channels.data}
        keyExtractor={(c) => String(c.id)}
        renderItem={({ item }) => (
          <ListRow
            title={item.name}
            subtitle={item.description || `${item.streams.length} stream${item.streams.length > 1 ? 's' : ''}`}
            onPress={() => play(item)}
            right={nowPlaying?.channel.id === item.id ? <Txt color={theme.accentText}>●</Txt> : undefined}
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  player: { margin: Spacing.three, gap: Spacing.one },
  controls: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.two, flexWrap: 'wrap' },
});
