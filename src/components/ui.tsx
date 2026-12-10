import type { LucideIcon } from 'lucide-react-native';
import { Check, CircleAlert } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, CONTENT_MAX, font, lineHeight, motion, radius, space, TOUCH, weight } from '@/lib/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** True when the user asked the OS (or browser) for less motion. */
export function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => alive && setReduce(v))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

/** Subtle press feedback (scale 0.97, 120 ms ease-out). Skipped under reduced motion. */
function usePressScale(disabled?: boolean) {
  const reduce = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const to = (value: number) => {
    if (reduce) return;
    Animated.timing(scale, { toValue: value, duration: motion.press, easing: motion.easeOut, useNativeDriver: motion.native }).start();
  };
  return {
    transform: { transform: [{ scale }] },
    onPressIn: () => !disabled && to(0.97),
    onPressOut: () => to(1),
  };
}

/** Fades content in (and lifts it 8 px) once, when it mounts. Opacity only under reduced motion. */
export function FadeIn({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduce = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: motion.enter, easing: motion.easeOut, useNativeDriver: motion.native }).start();
  }, [progress]);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : 8, 0] });
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

export function Screen({
  children,
  scroll = true,
  padded = true,
  maxWidth = CONTENT_MAX,
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  maxWidth?: number;
}) {
  const inner = <View style={[styles.inner, { maxWidth }, padded && styles.padded]}>{children}</View>;
  return (
    <SafeAreaView style={styles.screen} edges={['left', 'right', 'bottom']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {inner}
        </ScrollView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
}

export function Title({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[styles.title, style]} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[styles.h2, style]} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.body, muted && styles.muted, style]}>{children}</Text>;
}

export function Small({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.small, style]}>{children}</Text>;
}

/** Uppercase-free label for a group of controls or a card's context line. */
export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

type Tone = 'primary' | 'warning' | 'success' | 'danger';

const TONE_BG: Record<Tone, string> = {
  primary: colors.primarySoft,
  warning: colors.warningSoft,
  success: colors.successSoft,
  danger: colors.dangerSoft,
};

export function Card({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: Tone }) {
  return <View style={[styles.card, tone && { backgroundColor: TONE_BG[tone], borderColor: TONE_BG[tone] }, style]}>{children}</View>;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

const BUTTON_FG = {
  primary: colors.primaryText,
  danger: colors.primaryText,
  secondary: colors.primary,
  ghost: colors.primary,
} as const;

export function Button({ label, onPress, variant = 'primary', icon: Icon, disabled, loading, style, accessibilityHint }: ButtonProps) {
  const isDisabled = disabled || loading;
  const press = usePressScale(isDisabled);
  const fg = BUTTON_FG[variant];
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[styles.button, styles[`button_${variant}`], isDisabled && styles.buttonDisabled, press.transform, style]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {Icon ? <Icon size={18} color={fg} strokeWidth={2.25} /> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
        </>
      )}
    </AnimatedPressable>
  );
}

/** Icon-only control with a 44 px target. The label is required: it is the accessible name. */
export function IconButton({
  icon: Icon,
  label,
  onPress,
  color = colors.muted,
  active,
  size = 20,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
  active?: boolean;
  size?: number;
}) {
  const press = usePressScale();
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.iconButton, active && { backgroundColor: colors.primarySoft }, press.transform]}
    >
      <Icon size={size} color={active ? colors.primary : color} strokeWidth={2} fill={active ? colors.primary : 'transparent'} />
    </AnimatedPressable>
  );
}

export function Chip({ label, selected, onPress, icon: Icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: LucideIcon }) {
  const fg = selected ? colors.primaryText : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      hitSlop={4}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && !selected && styles.chipPressed]}
    >
      {Icon ? <Icon size={16} color={selected ? colors.primaryText : colors.muted} strokeWidth={2.25} /> : null}
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** A row the learner ticks off (role checkbox). */
export function CheckItem({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.check, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
        {checked ? <Check size={16} color={colors.primaryText} strokeWidth={3} /> : null}
      </View>
      <Text style={[styles.body, { flex: 1 }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.segment, selected && styles.segmentSelected]}
          >
            <Text numberOfLines={1} style={[styles.segmentText, selected && styles.segmentTextSelected]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const BADGE: Record<'muted' | Tone, { bg: string; fg: string }> = {
  muted: { bg: colors.surfaceAlt, fg: colors.muted },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  success: { bg: colors.successSoft, fg: colors.success },
  primary: { bg: colors.primarySoft, fg: colors.primary },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
};

export function Badge({ label, tone = 'muted' }: { label: string; tone?: 'muted' | Tone }) {
  return (
    <View style={[styles.badge, { backgroundColor: BADGE[tone].bg }]}>
      <Text style={[styles.badgeText, { color: BADGE[tone].fg }]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, tone = 'primary' }: { value: number; tone?: 'primary' | 'success' | 'warning' | 'danger' }) {
  const color = tone === 'success' ? colors.success : tone === 'warning' ? colors.warning : tone === 'danger' ? colors.danger : colors.primary;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}>
      <View style={[styles.progressFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function Divider() {
  return <View style={styles.divider} />;
}

export function Notice({ children }: { children: ReactNode }) {
  return <Text style={styles.notice}>{children}</Text>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <View style={styles.errorBox}>
      <CircleAlert size={18} color={colors.danger} strokeWidth={2.25} />
      <Text style={styles.error} accessibilityRole="alert">
        {children}
      </Text>
    </View>
  );
}

export const UNREVIEWED_NOTE = 'AI-drafted practice content, not yet reviewed by a teacher.';
export const ESTIMATE_NOTE = 'Practice estimate, not an official TCF result.';

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { flexGrow: 1 },
  inner: { flex: 1, width: '100%', alignSelf: 'center', gap: space.lg },
  padded: { paddingHorizontal: space.lg, paddingTop: space.xl, paddingBottom: space.xxl },
  title: { fontSize: font.title, lineHeight: lineHeight.title, fontWeight: weight.bold, color: colors.text, letterSpacing: -0.4 },
  h2: { fontSize: font.large, lineHeight: lineHeight.large - 3, fontWeight: weight.semibold, color: colors.text, letterSpacing: -0.2 },
  body: { fontSize: font.body, lineHeight: lineHeight.body, color: colors.text },
  muted: { color: colors.muted },
  small: { fontSize: font.small, lineHeight: lineHeight.small, color: colors.muted },
  label: { fontSize: font.small, lineHeight: lineHeight.small, color: colors.muted, fontWeight: weight.semibold },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.md,
  },
  button: {
    minHeight: TOUCH + 4,
    borderRadius: radius.md,
    paddingHorizontal: space.lg + 2,
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button_primary: { backgroundColor: colors.primary },
  button_secondary: { backgroundColor: colors.primarySoft },
  button_ghost: { backgroundColor: 'transparent', paddingHorizontal: space.md },
  button_danger: { backgroundColor: colors.danger },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { fontSize: font.body, lineHeight: lineHeight.small, fontWeight: weight.semibold },
  iconButton: { width: TOUCH, height: TOUCH, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: 36,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipPressed: { backgroundColor: colors.surfaceAlt },
  chipText: { fontSize: font.small, lineHeight: lineHeight.small, fontWeight: weight.medium },
  check: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TOUCH, borderRadius: radius.sm, paddingHorizontal: space.xs },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  checkBoxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  segmented: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: 4, gap: 4 },
  segment: { flex: 1, minHeight: 38, paddingHorizontal: space.xs, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  segmentSelected: { backgroundColor: colors.card, boxShadow: '0 1px 3px rgba(18, 24, 38, 0.12)' },
  segmentText: { color: colors.muted, fontWeight: weight.semibold, fontSize: font.small },
  segmentTextSelected: { color: colors.text },
  badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 3 },
  badgeText: { fontSize: font.caption, lineHeight: lineHeight.caption, fontWeight: weight.semibold },
  progressTrack: { height: 6, backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  notice: { fontSize: font.caption, lineHeight: lineHeight.caption + 2, color: colors.muted },
  errorBox: {
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'flex-start',
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: space.md,
  },
  error: { flex: 1, color: colors.danger, fontSize: font.small, lineHeight: lineHeight.small, fontWeight: weight.medium },
});
