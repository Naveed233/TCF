import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COURSES, listeningFor, readingFor, STARTER_LESSONS, type CourseSkill } from '@core/index';

import { CocoSays } from '@/components/coco';
import { CourseBadge, courseTitle, SKILL_ICON, SKILL_LABEL, SKILL_ROUTE } from '@/components/course';
import { Plus } from '@/components/icons';
import { Button, Card, Chip, H2, Label, Notice, Row, Screen, Segmented, Small } from '@/components/ui';
import { BRAND } from '@/lib/brand';
import { activeProfile, resultsFor, type Profile } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, courseColors, font, fonts, lineHeight, radius, shadow, space } from '@/lib/theme';

export default function Home() {
  const { state, dispatch } = useStore();
  const profile = activeProfile(state);
  if (!profile) return <Redirect href="/onboarding" />;
  const course = COURSES[profile.courseId];
  const tint = courseColors[profile.courseId];
  const rtl = course.direction === 'rtl';
  const done = resultsFor(state, profile.id);

  return (
    <Screen>
      <CocoSays mood="happy" line={course.greeting.text} en={course.greeting.en} rtl={rtl} />

      {state.profiles.length > 1 ? (
        <View style={{ gap: space.xs }}>
          <Label>Learner</Label>
          <Row>
            {state.profiles.map((p) => (
              <Chip key={p.id} label={p.name} selected={p.id === profile.id} onPress={() => dispatch({ type: 'switchProfile', id: p.id })} />
            ))}
          </Row>
        </View>
      ) : null}

      <Card style={{ backgroundColor: tint.soft, borderColor: tint.soft, boxShadow: 'none' }}>
        <Row style={{ flexWrap: 'nowrap' }}>
          <CourseBadge courseId={profile.courseId} size={52} />
          <View style={{ flex: 1, gap: space.xxs }}>
            <H2>{profile.name}</H2>
            <Small style={{ color: tint.text }}>{courseTitle(profile.courseId)}</Small>
          </View>
        </Row>
        <Label>Level</Label>
        <Segmented
          options={course.levels.map((l) => ({ value: l.id, label: l.id.length <= 3 ? l.id : (l.short ?? l.label) }))}
          value={profile.levelId}
          onChange={(levelId) => dispatch({ type: 'setLevel', profileId: profile.id, levelId })}
        />
        <Small>{course.levels.find((l) => l.id === profile.levelId)?.description}</Small>
      </Card>

      <View style={styles.grid}>
        {course.skills.map((skill) => {
          const Icon = SKILL_ICON[skill];
          return (
            <Pressable
              key={skill}
              accessibilityRole="button"
              accessibilityLabel={`Open ${SKILL_LABEL[skill]}`}
              onPress={() => router.push(SKILL_ROUTE[skill])}
              style={({ pressed }) => [styles.tile, pressed && { backgroundColor: colors.surfaceAlt }]}
            >
              <View style={[styles.tileIcon, { backgroundColor: tint.soft }]}>
                <Icon size={28} color={tint.text} duotone />
              </View>
              <Text style={styles.tileLabel}>{SKILL_LABEL[skill]}</Text>
              {progressLine(skill, profile, done) ? <Small>{progressLine(skill, profile, done)}</Small> : null}
            </Pressable>
          );
        })}
      </View>

      <Button label="Add a learner" icon={Plus} variant="secondary" onPress={() => router.push('/onboarding')} />
      <Notice>{BRAND.full}: a private family app. Practice content is AI-drafted unless marked otherwise.</Notice>
    </Screen>
  );
}

/** "3 of 6 done" for skills with practice items at this level; null for the others. */
function progressLine(skill: CourseSkill, profile: Profile, done: Map<string, { correct: boolean }>): string | null {
  if (skill === 'hadith' || skill === 'duas') {
    const prefix = skill === 'hadith' ? 'hadith:' : 'duas-hadith:';
    const opened = [...done.keys()].filter((k) => k.startsWith(prefix)).length;
    return opened ? `${opened} opened` : null;
  }
  let ids: string[] = [];
  if (skill === 'lessons') ids = STARTER_LESSONS.map((l) => l.id);
  if (skill === 'listening' && profile.courseId !== 'ar-quran') ids = listeningFor(profile.courseId, profile.levelId).map((i) => i.id);
  if (skill === 'reading' && profile.courseId === 'ja') ids = readingFor(profile.levelId).flatMap((p) => p.questions.map((q) => q.id));
  if (!ids.length) return null;
  const answered = ids.filter((id) => done.has(id));
  const right = answered.filter((id) => done.get(id)!.correct).length;
  return answered.length ? `${answered.length} of ${ids.length} done · ${right} correct` : `${ids.length} to do at this level`;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: {
    flexGrow: 1,
    flexBasis: 140,
    gap: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    boxShadow: shadow.card,
    padding: space.lg,
  },
  tileIcon: { width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { color: colors.heading, fontSize: font.large, lineHeight: lineHeight.large, fontFamily: fonts.heading },
});
