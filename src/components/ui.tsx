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

import type { Skill } from '@core/index';

import { Check, type IconComponent, WarningCircle } from '@/components/icons';
import { colors, CONTENT_MAX, font, lineHeight, motion, radius, shadow, skillColors, space, TOUCH, weight } from '@/lib/theme';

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

/** A raised white card. `tone` tints it for status; `skill` tints it with that skill's line colour. */
export function Card({ children, style, tone, skill }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: Tone; skill?: Skill }) {
  const tint = skill ? skillColors[skill].soft : tone ? TONE_BG[tone] : null;
  return <View style={[styles.card, tint !== null && { backgroundColor: tint, borderColor: tint, boxShadow: 'none' }, style]}>{children}</View>;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconComponent;
  /** Tints secondary and ghost buttons with this skill's colour (primary stays brand blue). */
  skill?: Skill;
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

function skillButton(skill: Skill, variant: NonNullable<ButtonProps['variant']>): { bg?: string; fg?: string } {
  const c = skillColors[skill];
  // Brand rule: primary actions are always French blue; skills tint secondary and ghost buttons.
  if (variant === 'secondary') return { bg: c.soft, fg: c.text };
  if (variant === 'ghost') return { fg: c.text };
  return {};
}

export function Button({ label, onPress, variant = 'primary', icon: Icon, skill, disabled, loading, style, accessibilityHint }: ButtonProps) {
  const isDisabled = disabled || loading;
  const press = usePressScale(isDisabled);
  const custom = skill ? skillButton(skill, variant) : {};
  const fg = custom.fg ?? BUTTON_FG[variant];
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
      style={[styles.button, styles[`button_${variant}`], custom.bg ? { backgroundColor: custom.bg } : null, isDisabled && styles.buttonDisabled, press.transform, style]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {Icon ? <Icon size={20} color={fg} /> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
        </>
      )}
    </AnimatedPressable>
  );
}

/** Icon-only control with a 44 px target. The label is required: it is the accessible name. */
export function IconButton({
  icon: Icon,
  activeIcon,
  label,
  onPress,
  color = colors.muted,
  activeColor = colors.primary,
  active,
  size = 20,
}: {
  icon: IconComponent;
  /** Shown instead of `icon` while active (e.g. a filled star). */
  activeIcon?: IconComponent;
  label: string;
  onPress: () => void;
  color?: string;
  activeColor?: string;
  active?: boolean;
  size?: number;
}) {
  const Shown = active && activeIcon ? activeIcon : Icon;
  const press = usePressScale();
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.iconButton, press.transform]}
    >
      <Shown size={size} color={active ? activeColor : color} />
    </AnimatedPressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon: Icon,
  skill,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconComponent;
  /** Selected chips take this skill's line colour. */
  skill?: Skill;
}) {
  const on = skill ? { bg: skillColors[skill].fill, fg: skillColors[skill].onFill } : { bg: colors.primary, fg: colors.primaryText };
  const fg = selected ? on.fg : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      hitSlop={4}
      style={({ pressed }) => [styles.chip, selected && { backgroundColor: on.bg, borderColor: on.bg }, pressed && !selected && styles.chipPressed]}
    >
      {Icon ? <Icon size={16} color={selected ? on.fg : colors.muted} /> : null}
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
        {checked ? <Check size={16} color={colors.primaryText} /> : null}
      </View>
      <Text style={[styles.body, { flex: 1 }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  skill,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** The selected segment's label takes this skill's line colour. */
  skill?: Skill;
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
            <Text numberOfLines={1} style={[styles.segmentText, selected && styles.segmentTextSelected, selected && skill ? { color: skillColors[skill].text } : null]}>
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

export function Badge({ label, tone = 'muted', skill }: { label: string; tone?: 'muted' | Tone; skill?: Skill }) {
  const c = skill ? { bg: skillColors[skill].soft, fg: skillColors[skill].text } : BADGE[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, tone = 'primary', color: override }: { value: number; tone?: 'primary' | 'success' | 'warning' | 'danger'; color?: string }) {
  const color = override ?? (tone === 'success' ? colors.success : tone === 'warning' ? colors.warning : tone === 'danger' ? colors.danger : colors.primary);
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
      <WarningCircle size={18} color={colors.danger} />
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
  title: { fontSize: font.title, lineHeight: lineHeight.title, ...weight.bold, color: colors.heading, letterSpacing: -0.3 },
  h2: { fontSize: font.large, lineHeight: lineHeight.large, ...weight.heading, color: colors.heading },
  body: { fontSize: font.body, lineHeight: lineHeight.body, ...weight.regular, color: colors.text },
  muted: { color: colors.muted },
  small: { fontSize: font.small, lineHeight: lineHeight.small, ...weight.regular, color: colors.muted },
  label: { fontSize: font.small, lineHeight: lineHeight.small, color: colors.muted, ...weight.semibold },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    boxShadow: shadow.card,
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
  buttonText: { fontSize: font.body + 1, lineHeight: lineHeight.body, ...weight.heading },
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
  chipPressed: { backgroundColor: colors.surfaceAlt },
  chipText: { fontSize: font.small, lineHeight: lineHeight.small, ...weight.medium },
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
  segmentSelected: { backgroundColor: colors.card, boxShadow: shadow.card },
  segmentText: { color: colors.muted, ...weight.semibold, fontSize: font.small },
  segmentTextSelected: { color: colors.text },
  badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 3 },
  badgeText: { fontSize: font.caption, lineHeight: lineHeight.caption, ...weight.semibold },
  progressTrack: { height: 8, backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  notice: { fontSize: font.caption, lineHeight: lineHeight.caption + 2, ...weight.regular, color: colors.muted },
  errorBox: {
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'flex-start',
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: space.md,
  },
  error: { flex: 1, color: colors.danger, fontSize: font.small, lineHeight: lineHeight.small, ...weight.medium },
});
