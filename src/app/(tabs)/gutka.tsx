import { useRouter } from 'expo-router';
import { SectionList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListRow, Loading, Message, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { listGutkaBanis } from '@/lib/db/content';
import { useAppData } from '@/providers/app-data';

export default function GutkaScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { content } = useAppData();
  const banis = useAsync('gutka', () => listGutkaBanis(content));

  const body = () => {
    if (banis.error) return <Message isError title="Could not load banis" detail={banis.error} />;
    if (!banis.data) return <Loading />;
    const sections = [
      { title: 'Nitnem', data: banis.data.filter((b) => b.nitnem === 1) },
      { title: 'More banis', data: banis.data.filter((b) => b.nitnem !== 1) },
    ];
    return (
      <SectionList
        sections={sections}
        keyExtractor={(b) => String(b.id)}
        renderSectionHeader={({ section }) => (
          <Txt kind="label" style={[styles.section, { backgroundColor: theme.background }]}>
            {section.title}
          </Txt>
        )}
        renderItem={({ item }) => (
          <ListRow
            title={item.name_pa}
            subtitle={item.name_en}
            isGurmukhi
            onPress={() => router.push({ pathname: '/gutka/[id]', params: { id: String(item.id) } })}
          />
        )}
      />
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      <Txt kind="title" style={styles.title}>
        Gutka Sahib
      </Txt>
      {body()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  title: { fontSize: 30, lineHeight: 36, paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  section: { paddingHorizontal: Spacing.three, paddingTop: Spacing.four, paddingBottom: Spacing.two },
});
