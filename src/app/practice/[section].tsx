import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { itemsFor, newReviewCard, PRACTICE_LEVELS } from '@core/index';

import { Badge, Body, Button, Card, Chip, ErrorText, H2, Notice, Row, Screen, Small, UNREVIEWED_NOTE } from '@/components/ui';
import { syncInsert } from '@/lib/backend';
import { uuid } from '@/lib/ids';
import { speakFrench, stopSpeaking } from '@/lib/speech';
import { useStore } from '@/lib/store';
import { colors, font, radius, space } from '@/lib/theme';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function PracticeSet() {
  const { section, level } = useLocalSearchParams<{ section: 'CE' | 'CO'; level: string }>();
  const items = itemsFor(section, level);
  const levelLabel = PRACTICE_LEVELS.find((l) => l.id === level)?.label ?? level;
  const { dispatch } = useStore();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showGloss, setShowGloss] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [plays, setPlays] = useState(0);

  useEffect(() => () => stopSpeaking(), []);

  function goTo(i: number) {
    stopSpeaking();
    setShowGloss(false);
    setShowTranscript(false);
    setPlays(0);
    setIndex(i);
  }

  if (items.length === 0) {
    return (
      <Screen>
        <ErrorText>No questions at this level yet.</ErrorText>
      </Screen>
    );
  }

  const item = items[Math.min(index, items.length - 1)]!;
  const chosen = answers[item.id];
  const answered = chosen !== undefined;
  const done = Object.keys(answers).length === items.length;
  const correctCount = items.filter((i) => answers[i.id] === i.answerIndex).length;

  function choose(optionIndex: number) {
    if (answered) return;
    const correct = optionIndex === item.answerIndex;
    setAnswers((a) => ({ ...a, [item.id]: optionIndex }));
    const attempt = {
      id: uuid(),
      itemId: item.id,
      section: item.section,
      targetNclc: item.targetNclc,
      chosenIndex: optionIndex,
      correct,
      mode: 'practice' as const,
      at: new Date().toISOString(),
    };
    dispatch({ type: 'addAttempt', attempt });
    void syncInsert('attempts', {
      id: attempt.id,
      item_id: attempt.itemId,
      section: attempt.section,
      target_nclc: attempt.targetNclc,
      chosen_index: attempt.chosenIndex,
      correct: attempt.correct,
      mode: attempt.mode,
      created_at: attempt.at,
    });
    if (!correct) {
      dispatch({
        type: 'upsertCards',
        cards: [newReviewCard('item', item.id, item.question, `${item.options[item.answerIndex]}\n${item.explanation}`, new Date())],
      });
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: `${section === 'CE' ? 'Reading' : 'Listening'} · ${levelLabel}` }} />
      <View style={styles.grid} accessibilityLabel="Question navigator">
        {items.map((it, i) => {
          const a = answers[it.id];
          const state = a === undefined ? 'open' : a === it.answerIndex ? 'right' : 'wrong';
          return (
            <Pressable
              key={it.id}
              onPress={() => goTo(i)}
              accessibilityRole="button"
              accessibilityLabel={`Question ${i + 1}, ${state === 'open' ? 'not answered' : state === 'right' ? 'correct' : 'incorrect'}`}
              style={[
                styles.cell,
                state === 'right' && { backgroundColor: colors.successSoft, borderColor: colors.success },
                state === 'wrong' && { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                i === index && { borderWidth: 2, borderColor: colors.primary },
              ]}
            >
              <Text style={styles.cellText}>{i + 1}</Text>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Small>
            Question {index + 1} of {items.length} · {item.cefr}
          </Small>
          <Badge label={item.topic} />
        </Row>
        {section === 'CE' ? (
          <Text style={styles.passage}>{item.passage}</Text>
        ) : (
          <View style={{ gap: space.sm }}>
            <Row>
              <Button
                label={plays === 0 ? '▶ Listen' : '▶ Listen again'}
                onPress={() => {
                  setPlays((p) => p + 1);
                  speakFrench(item.script ?? '');
                }}
              />
              <Button
                label="Slower"
                variant="ghost"
                onPress={() => {
                  setPlays((p) => p + 1);
                  speakFrench(item.script ?? '', undefined, 0.7);
                }}
              />
            </Row>
            <Small>In the real test you hear each recording once. Try to answer after one listen.</Small>
            {answered ? (
              <Chip label={showTranscript ? 'Hide transcript' : 'Show transcript'} selected={showTranscript} onPress={() => setShowTranscript((v) => !v)} />
            ) : null}
            {showTranscript ? <Text style={styles.passage}>{item.script}</Text> : null}
          </View>
        )}
        {item.glossary.length ? (
          <Chip label={showGloss ? 'Hide words to know' : 'Words to know'} selected={showGloss} onPress={() => setShowGloss((v) => !v)} />
        ) : null}
        {showGloss ? item.glossary.map((g) => <Small key={g.term}>• {g.term}: {g.meaning}</Small>) : null}
      </Card>

      <Card>
        <H2>{item.question}</H2>
        {item.options.map((opt, i) => {
          const isRight = i === item.answerIndex;
          const isChosen = chosen === i;
          return (
            <Pressable
              key={opt}
              onPress={() => choose(i)}
              disabled={answered}
              accessibilityRole="radio"
              accessibilityState={{ checked: isChosen, disabled: answered }}
              style={[
                styles.option,
                answered && isRight && { backgroundColor: colors.successSoft, borderColor: colors.success },
                answered && isChosen && !isRight && { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <Text style={styles.letter}>{LETTERS[i]}</Text>
              <Text style={styles.optionText}>{opt}</Text>
            </Pressable>
          );
        })}
        {answered ? (
          <View style={{ gap: space.xs }}>
            <Body style={{ fontWeight: '700', color: chosen === item.answerIndex ? colors.success : colors.danger }}>
              {chosen === item.answerIndex ? 'Correct!' : `Not quite. The answer is ${LETTERS[item.answerIndex]}.`}
            </Body>
            <Body>{item.explanation}</Body>
            {chosen !== item.answerIndex ? <Small>Added to your review deck.</Small> : null}
          </View>
        ) : null}
      </Card>

      <Row>
        <Button label="Previous" variant="secondary" onPress={() => goTo(Math.max(0, index - 1))} disabled={index === 0} />
        <Button label="Next" onPress={() => goTo(Math.min(items.length - 1, index + 1))} disabled={index === items.length - 1} />
      </Row>

      {done ? (
        <Card tone={correctCount / items.length >= 0.8 ? 'success' : 'warning'}>
          <H2>
            Set complete: {correctCount}/{items.length}
          </H2>
          <Body>
            {correctCount / items.length >= 0.8
              ? 'Strong result. Try the next level up.'
              : 'Review your mistakes, then try this level again.'}
          </Body>
          <Row>
            <Button label="Back to levels" variant="secondary" onPress={() => router.back()} />
            <Button label="Review mistakes" onPress={() => router.push('/review')} />
          </Row>
        </Card>
      ) : null}
      <Notice>{UNREVIEWED_NOTE}</Notice>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  cell: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: { color: colors.text, fontWeight: '600' },
  passage: { fontSize: font.large, lineHeight: 26, color: colors.text },
  option: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space.md,
    backgroundColor: colors.card,
  },
  letter: { fontWeight: '700', color: colors.primary, width: 18 },
  optionText: { flex: 1, fontSize: font.body, color: colors.text },
});
