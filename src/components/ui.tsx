/** Small shared building blocks used by every screen. */
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GurbaniFonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Screen({ children, scroll = false }: { children: ReactNode; scroll?: boolean }) {
  const theme = useTheme();
  const body = <View style={styles.content}>{children}</View>;
  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      {scroll ? <ScrollView contentContainerStyle={styles.scrollContent}>{body}</ScrollView> : body}
    </SafeAreaView>
  );
}

type TextKind = 'body' | 'caption' | 'title' | 'label' | 'gurmukhi';

export function Txt({
  children,
  kind = 'body',
  color,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  kind?: TextKind;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const theme = useTheme();
  const defaultColor = kind === 'caption' || kind === 'label' ? theme.textSecondary : kind === 'gurmukhi' ? theme.gurbani : theme.text;
  return (
    <Text numberOfLines={numberOfLines} style={[textStyles[kind], { color: color ?? defaultColor }, style]}>
      {children}
    </Text>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Txt kind="label" style={styles.sectionTitle}>
      {children}
    </Txt>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }, style]}>{children}</View>;
}

export function Chip({
  label,
  isSelected,
  onPress,
}: {
  label: string;
  isSelected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: isSelected ? theme.accent : theme.backgroundElement,
          borderColor: isSelected ? theme.accent : theme.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}>
      <Text style={[styles.chipText, { color: isSelected ? theme.onAccent : theme.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, isSelected && { backgroundColor: theme.background, borderColor: theme.border }]}>
            <Text style={[styles.segmentText, { color: isSelected ? theme.accent : theme.textSecondary }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  isGurmukhi = false,
  onPress,
  right,
}: {
  title: string;
  subtitle?: string;
  isGurmukhi?: boolean;
  onPress?: () => void;
  right?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: theme.border, backgroundColor: pressed ? theme.backgroundSelected : 'transparent' }]}>
      <View style={styles.rowText}>
        <Txt kind={isGurmukhi ? 'gurmukhi' : 'body'}>{title}</Txt>
        {subtitle ? <Txt kind="caption">{subtitle}</Txt> : null}
      </View>
      {right}
    </Pressable>
  );
}

export function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: theme.border }]}>
      <Txt style={styles.rowText}>{label}</Txt>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: theme.accent, false: theme.border }} accessibilityLabel={label} />
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary' }: { label: string; onPress: () => void; kind?: 'primary' | 'quiet' }) {
  const theme = useTheme();
  const isPrimary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: isPrimary ? theme.accent : theme.accentSoft, opacity: pressed ? 0.8 : 1 },
      ]}>
      <Text style={[styles.buttonText, { color: isPrimary ? theme.onAccent : theme.accent }]}>{label}</Text>
    </Pressable>
  );
}

export function Loading() {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={theme.accent} />
    </View>
  );
}

export function Message({ title, detail, isError = false }: { title: string; detail?: string; isError?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <Txt kind="title" color={isError ? theme.danger : undefined} style={styles.centerText}>
        {title}
      </Txt>
      {detail ? (
        <Txt kind="caption" style={styles.centerText}>
          {detail}
        </Txt>
      ) : null}
    </View>
  );
}

const textStyles = StyleSheet.create({
  body: { fontSize: 16, lineHeight: 23 },
  caption: { fontSize: 13, lineHeight: 18 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  gurmukhi: { fontSize: 19, lineHeight: 30, fontFamily: GurbaniFonts.gurmukhi },
});

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  scrollContent: { paddingBottom: Spacing.six },
  sectionTitle: { marginTop: Spacing.four, marginBottom: Spacing.two, marginHorizontal: Spacing.three },
  card: { borderRadius: Radius.medium, borderWidth: StyleSheet.hairlineWidth, padding: Spacing.three },
  chip: { borderRadius: Radius.pill, borderWidth: 1, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  chipText: { fontSize: 14, fontWeight: '600' },
  segmented: { flexDirection: 'row', borderRadius: Radius.medium, borderWidth: StyleSheet.hairlineWidth, padding: 3 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: Radius.small, borderWidth: StyleSheet.hairlineWidth, borderColor: 'transparent' },
  segmentText: { fontSize: 14, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, gap: 2 },
  button: { borderRadius: Radius.medium, paddingVertical: 12, paddingHorizontal: Spacing.four, alignItems: 'center' },
  buttonText: { fontSize: 15, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five, gap: Spacing.two },
  centerText: { textAlign: 'center' },
});
