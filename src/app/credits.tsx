import { StyleSheet, View } from 'react-native';

import { Card, Screen, SectionTitle, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { CREDITS } from '@/lib/credits';

export default function CreditsScreen() {
  return (
    <Screen scroll>
      <View style={styles.intro}>
        <Txt kind="gurmukhi" style={styles.mool}>
          ਵਾਹਿਗੁਰੂ ਜੀ ਕਾ ਖਾਲਸਾ, ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫਤਹਿ
        </Txt>
        <Txt kind="caption">With gratitude to everyone whose seva made this app possible.</Txt>
      </View>
      {CREDITS.map((group) => (
        <View key={group.title}>
          <SectionTitle>{group.title}</SectionTitle>
          <Card style={styles.card}>
            {group.items.map((item) => (
              <View key={item.name} style={styles.item}>
                <Txt style={styles.name}>{item.name}</Txt>
                <Txt kind="caption">{item.detail}</Txt>
              </View>
            ))}
          </Card>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { padding: Spacing.three, gap: Spacing.two },
  mool: { fontSize: 20 },
  card: { marginHorizontal: Spacing.three, gap: Spacing.three },
  item: { gap: 2 },
  name: { fontWeight: '700' },
});
