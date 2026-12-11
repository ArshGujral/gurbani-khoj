/** Help: how to use each part of the app. */
import { StyleSheet, View } from 'react-native';

import { Screen, SectionTitle, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useScript } from '@/hooks/use-script';

const TOPICS: readonly { title: string; body: string[] }[] = [
  {
    title: 'Searching',
    body: [
      '1st Chars: type the first letter of each word, e.g. ਰਜਤਤ for "ਰਸਨਾ ਜਪਤੀ ਤੂਹੀ ਤੂਹੀ".',
      'Word: type whole words. Turn on Fuzzy to allow small spelling differences.',
      'Ang: type a page number to open that ang.',
      'Starts with / Anywhere / Exact decide where in a line the letters must match (Query format in Settings).',
      'Tap the granth chips to choose which granths are searched.',
    ],
  },
  {
    title: 'The built-in keyboard',
    body: [
      'The keyboard types Gurmukhi straight away. Tap ਪੰ/हि to switch between Gurmukhi and Hindi letters.',
      '⇧ shows the second set of letters (ਅ, ਓ, ੲ and the dotted letters), ?੧੨੩ shows numbers and signs.',
      'Tap ABC beside the search box to use your phone keyboard instead (English letters work too, as in the font: rsnw = ਰਸਨਾ).',
      'You can turn the built-in keyboard off in Settings › Keyboard.',
    ],
  },
  {
    title: 'Reading',
    body: [
      'Settings › View options chooses AutoScroll view (each line with its translations) or Granth view (Gurbani only, as a page).',
      'The round ▼ button scrolls the page by itself; tap it again, or touch the page, to stop. Set the speed in Settings.',
      'Shabad language shows Gurbani in Gurmukhi, Hindi or both, in any of the classic fonts.',
      'On a shabad: Share sends it as a picture or text, ＋ adds it to a compiled bani, ♡ saves it to Favorites.',
    ],
  },
  {
    title: 'Sehaj Paath',
    body: ['Start a Sehaj Paath from the home screen. The app remembers the ang you reached; tap Next ang as you go. Paaths in progress and completed are listed separately.'],
  },
  {
    title: 'Compiled Hymns',
    body: ['Create your own banis (for kirtan programmes or study) by adding shabads with ＋. Use Edit to reorder, rename or remove.'],
  },
  {
    title: 'Backup and restore',
    body: [
      'Backup Data saves your favorites, notes, tags, compiled banis and Sehaj Paaths to a file. Restore Data reads such a file back, on this or another device.',
      'Your data stays on this device (in this browser, on the website) until you back it up.',
    ],
  },
  {
    title: 'Using it on iPhone',
    body: ['Open the website in Safari, tap Share, then Add to Home Screen. It then opens full screen like an app.'],
  },
];

export default function HelpScreen() {
  const { text: inScript } = useScript();
  return (
    <Screen scroll>
      {TOPICS.map((topic) => (
        <View key={topic.title}>
          <SectionTitle>{topic.title}</SectionTitle>
          <View style={styles.body}>
            {topic.body.map((line) => (
              <Txt key={line}>• {inScript(line)}</Txt>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: Spacing.three, gap: Spacing.two, paddingBottom: Spacing.two },
});
