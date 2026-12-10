import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Circle, Ellipse, Path, Rect, Svg, Text as SvgText } from 'react-native-svg';

import { brand, colors, font, lineHeight, radius, shadow, space, weight } from '@/lib/theme';

/**
 * Coco, the family's practice buddy: a friendly rooster in a red scarf and a plain navy shirt
 * (language-neutral: no beret or stripes in V2).
 * Drawn in code (flat vector) as a stand-in until illustrated artwork exists.
 */
export type CocoMood = 'happy' | 'thinking' | 'encouraging' | 'celebrating' | 'determined';

const N = brand.navy;
const RED = brand.red;
const BEAK = '#F7A928';
const SW = 3.5;
const SHIRT = 'M44 200 Q46 160 74 152 L126 152 Q154 160 156 200Z';

function Sparkle({ x, y, s, color = brand.gold }: { x: number; y: number; s: number; color?: string }) {
  const k = s * 0.18;
  return (
    <Path
      d={`M${x} ${y - s} Q${x + k} ${y - k} ${x + s} ${y} Q${x + k} ${y + k} ${x} ${y + s} Q${x - k} ${y + k} ${x - s} ${y} Q${x - k} ${y - k} ${x} ${y - s}Z`}
      fill={color}
    />
  );
}

function OpenEyes({ dx = 0, dy = 0 }: { dx?: number; dy?: number }) {
  return (
    <>
      <Ellipse cx={80} cy={98} rx={13} ry={16} fill="#FFFFFF" stroke={N} strokeWidth={SW} />
      <Ellipse cx={120} cy={98} rx={13} ry={16} fill="#FFFFFF" stroke={N} strokeWidth={SW} />
      <Circle cx={82 + dx} cy={101 + dy} r={7.5} fill={N} />
      <Circle cx={118 + dx} cy={101 + dy} r={7.5} fill={N} />
      <Circle cx={85 + dx} cy={97 + dy} r={2.6} fill="#FFFFFF" />
      <Circle cx={121 + dx} cy={97 + dy} r={2.6} fill="#FFFFFF" />
    </>
  );
}

function SmilingEyes() {
  return (
    <>
      <Path d="M68 101 Q80 86 92 101" fill="none" stroke={N} strokeWidth={4.5} strokeLinecap="round" />
      <Path d="M108 101 Q120 86 132 101" fill="none" stroke={N} strokeWidth={4.5} strokeLinecap="round" />
    </>
  );
}

function Beak({ open }: { open: boolean }) {
  return open ? (
    <>
      <Path d="M100 129 Q84 128 88 117 L112 117 Q116 128 100 129Z" fill="#B3212E" stroke={N} strokeWidth={SW} strokeLinejoin="round" />
      <Path d="M84 113 Q100 100 116 113 Q108 121 100 121 Q92 121 84 113Z" fill={BEAK} stroke={N} strokeWidth={SW} strokeLinejoin="round" />
    </>
  ) : (
    <Path d="M86 112 Q100 102 114 112 Q106 126 100 127 Q94 126 86 112Z" fill={BEAK} stroke={N} strokeWidth={SW} strokeLinejoin="round" />
  );
}

export function Coco({ mood = 'happy', size = 120 }: { mood?: CocoMood; size?: number }) {
  const smiling = mood === 'happy' || mood === 'celebrating';
  const closedBeak = mood === 'thinking' || mood === 'determined';
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Plain shirt */}
      <Path d={SHIRT} fill={N} stroke={N} strokeWidth={SW} strokeLinejoin="round" />
      {/* Wing: raised to celebrate, waving to encourage */}
      {mood === 'celebrating' ? (
        <Path d="M146 168 Q176 150 178 112 Q170 104 162 112 Q156 140 138 156Z" fill="#FFFFFF" stroke={N} strokeWidth={SW} strokeLinejoin="round" />
      ) : null}
      {mood === 'encouraging' ? (
        <>
          <Path d="M142 170 Q168 162 172 140 Q170 132 162 134 Q154 152 136 158Z" fill="#FFFFFF" stroke={N} strokeWidth={SW} strokeLinejoin="round" />
          <Rect x={160} y={112} width={12} height={26} rx={6} fill="#FFFFFF" stroke={N} strokeWidth={SW} />
        </>
      ) : null}
      {/* Comb on top of the head */}
      <Circle cx={86} cy={50} r={11} fill={RED} stroke={N} strokeWidth={SW} />
      <Circle cx={101} cy={41} r={12} fill={RED} stroke={N} strokeWidth={SW} />
      <Circle cx={116} cy={49} r={11} fill={RED} stroke={N} strokeWidth={SW} />
      {/* Head */}
      <Path
        d="M100 46 C134 46 154 70 152 104 C150 136 128 154 100 154 C72 154 50 136 48 104 C46 70 66 46 100 46Z"
        fill="#FFFFFF"
        stroke={N}
        strokeWidth={SW}
      />
      <Ellipse cx={68} cy={118} rx={9} ry={6} fill="#FF8FA0" opacity={0.55} />
      <Ellipse cx={132} cy={118} rx={9} ry={6} fill="#FF8FA0" opacity={0.55} />
      {/* Brows and eyes */}
      {mood === 'thinking' ? <Path d="M108 76 Q120 70 132 76" fill="none" stroke={N} strokeWidth={4} strokeLinecap="round" /> : null}
      {mood === 'encouraging' ? (
        <>
          <Path d="M68 76 Q80 70 92 75" fill="none" stroke={N} strokeWidth={4} strokeLinecap="round" />
          <Path d="M108 75 Q120 70 132 76" fill="none" stroke={N} strokeWidth={4} strokeLinecap="round" />
        </>
      ) : null}
      {mood === 'determined' ? (
        <>
          <Path d="M68 78 L92 85" stroke={N} strokeWidth={4.5} strokeLinecap="round" />
          <Path d="M132 78 L108 85" stroke={N} strokeWidth={4.5} strokeLinecap="round" />
        </>
      ) : null}
      {smiling ? <SmilingEyes /> : <OpenEyes dx={mood === 'thinking' ? -3 : 0} dy={mood === 'thinking' ? -5 : mood === 'determined' ? 1 : 0} />}
      {/* Wattle, beak, scarf */}
      <Path d="M96 126 Q90 142 98 146 Q103 140 101 128Z" fill={RED} stroke={N} strokeWidth={SW - 0.5} strokeLinejoin="round" />
      <Beak open={!closedBeak} />
      <Path d="M66 146 Q100 162 134 146 L138 158 Q100 176 62 158Z" fill={RED} stroke={N} strokeWidth={SW} strokeLinejoin="round" />
      <Path d="M72 158 L64 186 L80 182 L84 162Z" fill={RED} stroke={N} strokeWidth={SW} strokeLinejoin="round" />
      {mood === 'celebrating' ? (
        <>
          <Sparkle x={34} y={58} s={11} />
          <Sparkle x={168} y={70} s={9} />
          <Sparkle x={160} y={20} s={6} color={RED} />
        </>
      ) : null}
      {mood === 'thinking' ? (
        <SvgText x={152} y={64} fontSize={38} fontWeight="800" fill={N}>
          ?
        </SvgText>
      ) : null}
    </Svg>
  );
}

/** Coco with a speech bubble: a short line in the course language, optionally with its English meaning. */
export function CocoSays({
  mood,
  line,
  en,
  rtl,
  size = 88,
  children,
}: {
  mood: CocoMood;
  line: string;
  en?: string;
  rtl?: boolean;
  size?: number;
  children?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <Coco mood={mood} size={size} />
      <View style={styles.bubble}>
        <View style={styles.tail} />
        <Text style={[styles.line, rtl && { writingDirection: 'rtl', textAlign: 'right' }]}>{line}</Text>
        {en ? <Text style={styles.en}>{en}</Text> : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  bubble: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    boxShadow: shadow.card,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    gap: space.xxs,
  },
  tail: {
    position: 'absolute',
    left: -7,
    top: '50%',
    marginTop: -7,
    width: 14,
    height: 14,
    backgroundColor: colors.card,
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    transform: [{ rotate: '45deg' }],
  },
  line: { color: colors.heading, fontSize: font.large, lineHeight: lineHeight.large, ...weight.bold },
  en: { color: colors.muted, fontSize: font.small, lineHeight: lineHeight.small, ...weight.regular },
});
