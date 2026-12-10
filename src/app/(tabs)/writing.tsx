import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { countWords, TASK_SPECS, WRITING_SETS } from '@core/index';

import { CaretRight } from '@/components/icons';
import { SkillTitle } from '@/components/skill';
import { Badge, Body, Card, H2, Notice, Row, Screen, Small, UNREVIEWED_NOTE } from '@/components/ui';
import { draftKey } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, radius, shadow, skillColors, space } from '@/lib/theme';

const LINE = skillColors.EE;

export default function WritingHome() {
  const { state } = useStore();
  return (
    <Screen>
      <SkillTitle skill="EE">Writing (Expression écrite)</SkillTitle>
      <Body muted>
        Three tasks, 60 minutes. Each set has a short message, an article or letter, and an opinion text with two documents.
      </Body>
      <Card>
        <H2>The three tasks</H2>
        {TASK_SPECS.writing.tasks.map((t) => (
          <Body key={t.task} muted>
            Task {t.task}: {t.label} · {t.words[0]}–{t.words[1]} words · about {t.suggestedMinutes[0]}–{t.suggestedMinutes[1]} min
          </Body>
        ))}
      </Card>
      {WRITING_SETS.map((set) => {
        const words = set.tasks.map((t) => countWords(state.drafts[draftKey(set.id, t.task)]?.text ?? ''));
        const graded = state.writing.filter((w) => w.setId === set.id && w.feedback).length;
        return (
          <Pressable
            key={set.id}
            accessibilityRole="button"
            accessibilityLabel={`Open writing set ${set.theme}`}
            onPress={() => router.push({ pathname: '/writing/[setId]', params: { setId: set.id, task: '1' } })}
            style={({ pressed }) => [styles.set, pressed && styles.setPressed]}
          >
            <View style={{ flex: 1, gap: space.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <H2>{set.theme}</H2>
                {graded ? <Badge label={`${graded} graded`} tone="success" /> : null}
              </Row>
              <View style={styles.tasks}>
                {set.tasks.map((t, i) => (
                  <Row key={t.task} style={{ flexWrap: 'nowrap' }}>
                    <View style={[styles.dot, words[i] ? styles.dotOn : null]} />
                    <Small style={words[i] ? { color: LINE.text } : undefined}>
                      Task {t.task}: {words[i] ? `${words[i]} words drafted` : 'not started'}
                    </Small>
                  </Row>
                ))}
              </View>
            </View>
            <CaretRight size={20} color={LINE.text} />
          </Pressable>
        );
      })}
      <Notice>{UNREVIEWED_NOTE}</Notice>
    </Screen>
  );
}

const styles = StyleSheet.create({
  set: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    boxShadow: shadow.card,
    padding: space.lg,
  },
  setPressed: { backgroundColor: colors.surfaceAlt },
  tasks: { gap: space.xs },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: colors.borderStrong },
  dotOn: { backgroundColor: LINE.line, borderColor: LINE.line },
});
