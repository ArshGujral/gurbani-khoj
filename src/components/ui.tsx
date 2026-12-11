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

import { backdrop, glass, selectedGlass, softShadow } from '@/constants/glass';
import { GurbaniFonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useScript } from '@/hooks/use-script';
import { useTheme } from '@/hooks/use-theme';

/** The page background: the theme colour and, in the Frosted themes, a soft glow. */
export function Backdrop() {
  const theme = useTheme();
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, backdrop(theme)]} />;
}

export function Screen({ children, scroll = false }: { children: ReactNode; scroll?: boolean }) {
  const theme = useTheme();
  const body = <View style={styles.content}>{children}</View>;
  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      <Backdrop />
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
  const { script, text, fontFamily } = useScript();
  // Gurbani-script text (bani names, raags, Kosh) follows the app language: Devanagari when Hindi is chosen
  const isScript = kind === 'gurmukhi';
  const scriptColor = script === 'hindi' ? theme.hindi : theme.gurbani;
  const defaultColor = kind === 'caption' || kind === 'label' ? theme.textSecondary : isScript ? scriptColor : theme.text;
  return (
    <Text numberOfLines={numberOfLines} style={[textStyles[kind], { color: color ?? defaultColor }, isScript && { fontFamily }, style]}>
      {isScript && typeof children === 'string' ? text(children) : children}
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
  return <View style={[styles.card, glass(theme, false, true), softShadow, style]}>{children}</View>;
}

/**
 * A pill choice. `role` says how it behaves for screen readers: `radio` (one of a set), `checkbox`
 * (several may be on) or `button` (an action, never "on").
 */
export function Chip({
  label,
  isSelected,
  onPress,
  role = 'button',
}: {
  label: string;
  isSelected: boolean;
  onPress: () => void;
  role?: 'button' | 'radio' | 'checkbox';
}) {
  const theme = useTheme();
  const state = role === 'button' ? { 'aria-pressed': isSelected } : { 'aria-checked': isSelected };
  return (
    <Pressable
      role={role}
      {...state}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        isSelected ? selectedGlass(theme) : glass(theme),
        { opacity: pressed ? 0.75 : 1 },
      ]}>
      <Text style={[styles.chipText, { color: isSelected ? theme.onInk : theme.text }]}>{label}</Text>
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
    <View role="tablist" style={[styles.segmented, glass(theme)]}>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="tab"
            aria-selected={isSelected}
            onPress={() => onChange(option.value)}
            style={[styles.segment, isSelected && selectedGlass(theme)]}>
            <Text style={[styles.segmentText, { color: isSelected ? theme.onInk : theme.textSecondary }]}>{option.label}</Text>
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
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: theme.accent, false: theme.border }}
        thumbColor="#FFFFFF"
        {...{ activeThumbColor: '#FFFFFF' }}
        accessibilityLabel={label}
      />
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  isSmall = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'quiet';
  isSmall?: boolean;
  /** A small icon before the label. */
  icon?: ReactNode;
}) {
  const theme = useTheme();
  const isPrimary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isSmall && styles.buttonSmall,
        icon ? styles.buttonWithIcon : null,
        isPrimary ? selectedGlass(theme) : glass(theme),
        { opacity: pressed ? 0.8 : 1 },
      ]}>
      {icon}
      <Text style={[styles.buttonText, isSmall && styles.buttonTextSmall, { color: isPrimary ? theme.onInk : theme.text }]}>{label}</Text>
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

/** A centred message; `children` holds its actions (buttons) when it offers a way forward. */
export function Message({ title, detail, isError = false, children }: { title: string; detail?: string; isError?: boolean; children?: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.center} role={isError ? 'alert' : 'status'}>
      <Txt kind="title" color={isError ? theme.danger : undefined} style={styles.centerText}>
        {title}
      </Txt>
      {detail ? (
        <Txt kind="caption" style={styles.centerText}>
          {detail}
        </Txt>
      ) : null}
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

const textStyles = StyleSheet.create({
  body: { fontSize: 16, lineHeight: 23 },
  caption: { fontSize: 13, lineHeight: 18 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '300', letterSpacing: -0.4 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500', letterSpacing: 0.2 },
  gurmukhi: { fontSize: 19, lineHeight: 30, fontFamily: GurbaniFonts.gurmukhi },
});

const styles = StyleSheet.create({
  buttonWithIcon: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  screen: { flex: 1 },
  content: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  scrollContent: { paddingBottom: Spacing.six },
  sectionTitle: { marginTop: Spacing.four, marginBottom: Spacing.two, marginHorizontal: Spacing.three },
  card: { borderRadius: Radius.large, padding: Spacing.three + 4 },
  chip: { borderRadius: Radius.pill, paddingHorizontal: Spacing.three, minHeight: 44, justifyContent: 'center' },
  chipText: { fontSize: 14, fontWeight: '500' },
  segmented: { flexDirection: 'row', borderRadius: Radius.pill, padding: 4 },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: Radius.pill },
  segmentText: { fontSize: 14, fontWeight: '500' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, gap: 2 },
  button: { borderRadius: Radius.pill, paddingVertical: 11, paddingHorizontal: Spacing.four, alignItems: 'center' },
  buttonText: { fontSize: 15, fontWeight: '500' },
  buttonSmall: { paddingVertical: 6, paddingHorizontal: Spacing.three },
  buttonTextSmall: { fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five, gap: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.two, marginTop: Spacing.two },
  centerText: { textAlign: 'center' },
});
