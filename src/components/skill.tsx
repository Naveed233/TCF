import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Skill } from '@core/index';

import { BookOpen, ChatsCircle, Headphones, type IconComponent, PenNib } from '@/components/icons';
import { Title } from '@/components/ui';
import { radius, skillColors, space } from '@/lib/theme';

export const SKILL_ICON: Record<Skill, IconComponent> = { EO: ChatsCircle, EE: PenNib, CE: BookOpen, CO: Headphones };

/** The skill's tile: its icon in its colour on a soft tint. */
export function SkillBadge({ skill, size = 48 }: { skill: Skill; size?: number }) {
  const Icon = SKILL_ICON[skill];
  const c = skillColors[skill];
  return (
    <View style={[styles.badge, { width: size, height: size, backgroundColor: c.soft }]}>
      <Icon size={Math.round(size * 0.56)} color={c.text} duotone />
    </View>
  );
}

/** Screen title led by the skill's tile. */
export function SkillTitle({ skill, children }: { skill: Skill; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <SkillBadge skill={skill} size={44} />
      <View style={{ flex: 1 }}>
        <Title>{children}</Title>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
