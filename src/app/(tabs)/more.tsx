import { useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListRow, SectionTitle, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ALL_SOURCES } from '@/lib/db/types';
import { SOURCE_NAMES } from '@/lib/sources';

export default function MoreScreen() {
  const theme = useTheme();
  const router = useRouter();
  const go = (href: Href) => () => router.push(href);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView>
        <Txt kind="title" style={styles.title}>
          More
        </Txt>

        <SectionTitle>Read</SectionTitle>
        <ListRow title="Sri Guru Granth Sahib Ji, from Ang 1" subtitle="Read ang by ang" onPress={go({ pathname: '/ang/[source]/[ang]', params: { source: 'sggs', ang: '1' } })} />
        {ALL_SOURCES.map((source) => (
          <ListRow
            key={source}
            title={SOURCE_NAMES[source].full}
            subtitle="Browse by raag, writer and bani"
            onPress={go({ pathname: '/browse/[source]', params: { source } })}
          />
        ))}

        <SectionTitle>Tools</SectionTitle>
        <ListRow title="Gurbani Kosh" subtitle="Word meanings with examples" onPress={go('/kosh')} />
        <ListRow title="Jantri" subtitle="Gurpurabs, sangrands and events" onPress={go('/calendar')} />
        <ListRow title="Live Kirtan" subtitle="Radio streams from Gurdwaras" onPress={go('/radio')} />
        <ListRow title="History" subtitle="Recent searches and shabads" onPress={go('/history')} />

        <SectionTitle>App</SectionTitle>
        <ListRow title="Settings" subtitle="Translations, script, text size, theme" onPress={go('/settings')} />
        <ListRow title="Credits" subtitle="Everyone whose work makes this possible" onPress={go('/credits')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  title: { fontSize: 30, lineHeight: 36, paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
});
