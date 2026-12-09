import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { countWords, TASK_SPECS, WRITING_SETS } from '@core/index';

import { Badge, Body, Card, H2, Notice, Row, Screen, Small, Title, UNREVIEWED_NOTE } from '@/components/ui';
import { draftKey } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, space } from '@/lib/theme';

export default function WritingHome() {
  const { state } = useStore();
  return (
    <Screen>
      <Title>Writing (Expression écrite)</Title>
      <Body muted>
        Three tasks, 60 minutes. Each set has a short message, an article or letter, and an opinion text with two documents.
      </Body>
      <Card>
        <H2>The three tasks</H2>
        {TASK_SPECS.writing.tasks.map((t) => (
          <Small key={t.task}>
            Task {t.task}: {t.label} · {t.words[0]}–{t.words[1]} words · about {t.suggestedMinutes[0]}–{t.suggestedMinutes[1]} min
          </Small>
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
          >
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <H2>{set.theme}</H2>
                {graded ? <Badge label={`${graded} graded`} tone="success" /> : null}
              </Row>
              <View style={styles.tasks}>
                {set.tasks.map((t, i) => (
                  <Small key={t.task} style={words[i] ? { color: colors.primary } : undefined}>
                    Task {t.task}: {words[i] ? `${words[i]} words drafted` : 'not started'}
                  </Small>
                ))}
              </View>
            </Card>
          </Pressable>
        );
      })}
      <Notice>{UNREVIEWED_NOTE}</Notice>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tasks: { gap: space.xs },
});
