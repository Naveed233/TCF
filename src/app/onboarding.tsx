import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { COURSE_IDS, COURSES, type CourseId } from '@core/index';

import { CocoSays } from '@/components/coco';
import { CourseBadge } from '@/components/course';
import { ArrowRight } from '@/components/icons';
import { Body, Button, Card, Chip, H2, Label, Row, Screen, Small, Title } from '@/components/ui';
import { uuid } from '@/lib/ids';
import { MAX_PROFILES } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, courseColors, font, fonts, lineHeight, radius, space, TOUCH } from '@/lib/theme';

/** Adds a learner: name, course, starting level. Also the first screen on a new device. */
export default function NewLearner() {
  const { state, dispatch } = useStore();
  const [name, setName] = useState('');
  const [courseId, setCourseId] = useState<CourseId | null>(null);
  const [levelId, setLevelId] = useState<string | null>(null);
  const first = state.profiles.length === 0;
  const full = state.profiles.length >= MAX_PROFILES;
  const ready = name.trim().length > 0 && courseId !== null && levelId !== null && !full;

  function start() {
    if (!ready) return;
    dispatch({
      type: 'addProfile',
      profile: { id: uuid(), name: name.trim().slice(0, 40), courseId: courseId!, levelId: levelId!, createdAt: new Date().toISOString() },
    });
    router.replace('/');
  }

  return (
    <Screen>
      {first ? <CocoSays mood="celebrating" line="Bienvenue sur Parléo !" en="Your family's language practice: Japanese, Spanish and the Quran." size={96} /> : null}
      <Title>{first ? 'Who is learning?' : 'Add a learner'}</Title>
      <Card>
        <Label>Name</Label>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Naveed"
          placeholderTextColor={colors.subtle}
          accessibilityLabel="Learner name"
          maxLength={40}
          style={styles.input}
        />
      </Card>
      <Card>
        <H2>Course</H2>
        <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
          {COURSE_IDS.map((id) => {
            const c = COURSES[id];
            const checked = id === courseId;
            return (
              <Pressable
                key={id}
                onPress={() => {
                  setCourseId(id);
                  setLevelId(c.levels[0]!.id);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                accessibilityLabel={c.name}
                style={[styles.option, checked && { borderColor: courseColors[id].text, backgroundColor: courseColors[id].soft }]}
              >
                <CourseBadge courseId={id} size={44} />
                <View style={{ flex: 1, gap: space.xxs }}>
                  <Text style={styles.optionTitle}>{c.name}</Text>
                  <Small>{c.skills.map((s) => ({ lessons: 'guided lessons', speaking: 'speaking', listening: 'listening', reading: 'reading', quran: 'surahs with meaning', duas: 'duas', hadith: 'hadith' })[s]).join(' · ')}</Small>
                </View>
                <Text style={[styles.native, c.direction === 'rtl' && { writingDirection: 'rtl' }]}>{c.nativeName}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>
      {courseId ? (
        <Card>
          <H2>Start at</H2>
          <Row>
            {COURSES[courseId].levels.map((l) => (
              <Chip key={l.id} label={l.label} selected={l.id === levelId} onPress={() => setLevelId(l.id)} />
            ))}
          </Row>
          <Small>{COURSES[courseId].levels.find((l) => l.id === levelId)?.description}</Small>
        </Card>
      ) : null}
      {full ? <Body muted>This device already has {MAX_PROFILES} learners. Remove one in Settings first.</Body> : null}
      <Button label="Start" icon={ArrowRight} onPress={start} disabled={!ready} />
      {!first ? <Button label="Cancel" variant="ghost" onPress={() => router.back()} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: TOUCH + 4,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: font.body,
    lineHeight: lineHeight.body,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.card,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  optionTitle: { color: colors.heading, fontSize: font.body, lineHeight: lineHeight.body, fontFamily: fonts.heading },
  native: { color: colors.muted, fontSize: font.body, lineHeight: lineHeight.body },
});
