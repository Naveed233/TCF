import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { SKILL_INFO, type Skill } from '@core/index';

import { useReducedMotion } from '@/components/ui';
import { brand, font, ink, lineHeight, motion, skillColors, weight } from '@/lib/theme';

const SKILLS: Skill[] = ['EO', 'EE', 'CE', 'CO'];
const ROW = 52;
const LABEL = 112;
const LINE = 6;
const DOT = 12;
const HUB = 34;
const AXIS = 22;

/** Where each line starts: level 4, or lower when the target itself is low. */
function startLevel(target: number): number {
  return Math.max(1, Math.min(4, target - 2));
}

/**
 * The learner's route to their target, drawn as a transit map: one line per skill, a station per
 * NCLC level, all four lines meeting at the target interchange. Lines draw in once on mount and
 * the current station pulses twice; both are skipped under reduced motion.
 */
export function RouteMap({ target, levels }: { target: number; levels: Record<Skill, number | null> }) {
  const [width, setWidth] = useState(0);
  const reduce = useReducedMotion();
  const [draw] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (width === 0) return;
    if (reduce) {
      draw.setValue(1);
      pulse.setValue(1);
      return;
    }
    const lines = Animated.timing(draw, { toValue: 1, duration: 600, easing: motion.easeOut, useNativeDriver: false });
    const ping = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 900, easing: motion.easeOut, useNativeDriver: motion.native }),
      { iterations: 2 },
    );
    Animated.sequence([lines, ping]).start();
  }, [width, reduce, draw, pulse]);

  const start = startLevel(target);
  const x0 = LABEL;
  const x1 = Math.max(x0 + 1, width - HUB / 2);
  const xOf = (level: number) => x0 + ((level - start) / (target - start)) * (x1 - x0);
  const stations = Array.from({ length: target - start }, (_, i) => start + i);

  const summary = SKILLS.map((s) => {
    const n = levels[s];
    return `${SKILL_INFO[s].en}: ${n === null ? 'no estimate yet' : `about NCLC ${n}`}`;
  }).join('. ');

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width))}
      style={{ height: SKILLS.length * ROW + AXIS }}
      accessible
      accessibilityLabel={`Route to NCLC ${target}. ${summary}.`}
    >
      {width > 0 ? (
        <>
          {SKILLS.map((skill, row) => {
            const c = skillColors[skill];
            const n = levels[skill];
            const at = n === null ? null : Math.min(Math.max(n, start), target);
            const cy = row * ROW + ROW / 2;
            const reached = at === null ? 0 : xOf(at) - x0;
            return (
              <View key={skill} style={StyleSheet.absoluteFill} pointerEvents="none">
                <View style={[styles.label, { top: row * ROW }]}>
                  <Text style={styles.skill} numberOfLines={1}>
                    {SKILL_INFO[skill].en}
                  </Text>
                  <Text style={styles.level} numberOfLines={1}>
                    {n === null ? 'Not started' : `≈ NCLC ${n}`}
                  </Text>
                </View>
                {/* Track, then the stretch already travelled. */}
                <View style={[styles.line, { top: cy - LINE / 2, left: x0, width: x1 - x0, backgroundColor: ink.track }]} />
                <Animated.View
                  style={[
                    styles.line,
                    {
                      top: cy - LINE / 2,
                      left: x0,
                      backgroundColor: c.line,
                      width: draw.interpolate({ inputRange: [0, 1], outputRange: [0, reached] }),
                    },
                  ]}
                />
                {stations.map((level) => {
                  const passed = at !== null && level <= at;
                  return (
                    <View
                      key={level}
                      style={[
                        styles.dot,
                        {
                          top: cy - DOT / 2,
                          left: xOf(level) - DOT / 2,
                          borderColor: passed ? c.line : 'rgba(255, 255, 255, 0.35)',
                          backgroundColor: passed ? '#FFFFFF' : ink.bg,
                        },
                      ]}
                    />
                  );
                })}
                {at !== null && at < target ? (
                  <>
                    <Animated.View
                      style={[
                        styles.ping,
                        {
                          top: cy - 11,
                          left: xOf(at) - 11,
                          borderColor: c.line,
                          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }),
                          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }],
                        },
                      ]}
                    />
                    <View style={[styles.here, { top: cy - 9, left: xOf(at) - 9, borderColor: c.line }]} />
                  </>
                ) : null}
              </View>
            );
          })}
          <View style={[styles.hub, { left: x1 - HUB / 2, top: ROW / 2 - HUB / 2, height: (SKILLS.length - 1) * ROW + HUB }]}>
            <Text style={styles.hubText}>{target}</Text>
          </View>
          {stations.map((level) => (
            <Text key={level} style={[styles.axis, { left: xOf(level) - 12, top: SKILLS.length * ROW }]}>
              {level}
            </Text>
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { position: 'absolute', left: 0, width: LABEL - 12, height: ROW, justifyContent: 'center' },
  skill: { color: ink.text, fontSize: font.small, lineHeight: 18, ...weight.medium },
  level: { color: ink.muted, fontSize: font.caption, lineHeight: lineHeight.caption, ...weight.regular },
  line: { position: 'absolute', height: LINE, borderRadius: LINE / 2 },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 3 },
  here: { position: 'absolute', width: 18, height: 18, borderRadius: 9, borderWidth: 4, backgroundColor: '#FFFFFF' },
  ping: { position: 'absolute', width: 22, height: 22, borderRadius: 11, borderWidth: 3 },
  hub: {
    position: 'absolute',
    width: HUB,
    borderRadius: HUB / 2,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubText: { color: ink.bg, fontSize: font.large, lineHeight: 22, ...weight.bold },
  axis: { position: 'absolute', width: 24, textAlign: 'center', color: ink.muted, fontSize: font.caption, lineHeight: lineHeight.caption, ...weight.medium },
});
