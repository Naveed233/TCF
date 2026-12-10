import { StyleSheet, Text, View } from 'react-native';

import { COURSES, type CourseId, type CourseSkill } from '@core/index';

import { BookOpen, Books, ChatsCircle, GraduationCap, HandsPraying, Headphones, Scroll, type IconComponent } from '@/components/icons';
import { courseColors, font, radius, weight } from '@/lib/theme';

export const SKILL_LABEL: Record<CourseSkill, string> = {
  lessons: 'Learn',
  speaking: 'Speak',
  listening: 'Listen',
  reading: 'Read',
  quran: 'Quran',
  duas: 'Duas',
  hadith: 'Hadith',
};
export const SKILL_ICON: Record<CourseSkill, IconComponent> = {
  lessons: GraduationCap,
  speaking: ChatsCircle,
  listening: Headphones,
  reading: BookOpen,
  quran: Books,
  duas: HandsPraying,
  hadith: Scroll,
};
/** Tab route for each skill. */
export const SKILL_ROUTE: Record<CourseSkill, '/learn' | '/speak' | '/listen' | '/read' | '/quran' | '/duas' | '/hadith'> = {
  lessons: '/learn',
  speaking: '/speak',
  listening: '/listen',
  reading: '/read',
  quran: '/quran',
  duas: '/duas',
  hadith: '/hadith',
};

/** Square tile with the course's native name initial, in the course colour. */
export function CourseBadge({ courseId, size = 48 }: { courseId: CourseId; size?: number }) {
  const c = courseColors[courseId];
  const glyph = { ja: '日', es: 'Ñ', 'ar-quran': 'ق' }[courseId];
  return (
    <View style={[styles.badge, { width: size, height: size, backgroundColor: c.soft }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text style={[styles.glyph, { color: c.text, fontSize: size * 0.48 }]}>{glyph}</Text>
    </View>
  );
}

export function courseTitle(courseId: CourseId): string {
  const c = COURSES[courseId];
  return `${c.name} · ${c.nativeName}`;
}

const styles = StyleSheet.create({
  badge: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  glyph: { ...weight.bold, fontSize: font.title, includeFontPadding: false },
});
