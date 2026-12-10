import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { itemsFor, newReviewCard, PRACTICE_LEVELS } from '@core/index';

import { Coco } from '@/components/coco';
import { PersonSimpleWalk, Play, Translate } from '@/components/icons';
import { Badge, Body, Button, Card, Chip, ErrorText, H2, Notice, Row, Screen, Small, UNREVIEWED_NOTE } from '@/components/ui';
import { useListeningAudio } from '@/lib/audio';
import { syncInsert } from '@/lib/backend';
import { uuid } from '@/lib/ids';
import { speakFrench, stopSpeaking } from '@/lib/speech';
import { useStore } from '@/lib/store';
import { colors, font, fonts, lineHeight, radius, skillColors, space, TOUCH, weight } from '@/lib/theme';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function PracticeSet() {
  const { section, level } = useLocalSearchParams<{ section: 'CE' | 'CO'; level: string }>();
  const skill = section === 'CO' ? 'CO' : 'CE';
  const line = skillColors[skill];
  const items = itemsFor(section, level);
  const levelLabel = PRACTICE_LEVELS.find((l) => l.id === level)?.label ?? level;
  const { dispatch } = useStore();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showGloss, setShowGloss] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [plays, setPlays] = useState(0);

  const current = items[Math.min(index, items.length - 1)];
  const audio = useListeningAudio(section === 'CO' && current ? current.id : null);

  useEffect(() => () => stopSpeaking(), []);

  function goTo(i: number) {
    stopSpeaking();
    audio.stop();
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

  /** Natural recording when it is ready; otherwise the device's own voice. */
  function listen(rate: number) {
    setPlays((p) => p + 1);
    if (audio.state === 'ready') audio.play(rate);
    else speakFrench(item.script ?? '', undefined, rate < 1 ? 0.7 : 0.95);
  }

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
                i === index && { borderWidth: 2, borderColor: line.text },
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
              <Button skill={skill}
                label={plays === 0 ? 'Listen' : 'Listen again'}
                icon={Play}
                loading={audio.state === 'loading'}
                onPress={() => listen(1)}
              />
              <Button skill={skill}
                label="Slower"
                icon={PersonSimpleWalk}
                variant="ghost"
                disabled={audio.state === 'loading'}
                onPress={() => listen(0.75)}
              />
            </Row>
            {audio.state === 'loading' ? <Small>Preparing the recording…</Small> : null}
            {audio.state === 'ready' ? <Small>Natural voices, AI-generated.</Small> : null}
            {audio.state === 'failed' ? (
              <Small>Natural voice unavailable ({audio.error}). Using the voice built into your device instead.</Small>
            ) : null}
            <Small>In the real test you hear each recording once. Try to answer after one listen.</Small>
            {answered ? (
              <Chip skill={skill} label={showTranscript ? 'Hide transcript' : 'Show transcript'} selected={showTranscript} onPress={() => setShowTranscript((v) => !v)} />
            ) : null}
            {showTranscript ? <Text style={styles.passage}>{item.script}</Text> : null}
          </View>
        )}
        {item.glossary.length ? (
          <Chip skill={skill} label={showGloss ? 'Hide words to know' : 'Words to know'} icon={Translate} selected={showGloss} onPress={() => setShowGloss((v) => !v)} />
        ) : null}
        {showGloss ? (
          <View style={styles.gloss}>
            {item.glossary.map((g) => (
              <Small key={g.term}>
                <Small style={{ color: colors.text, fontFamily: fonts.semibold }}>{g.term}</Small>: {g.meaning}
              </Small>
            ))}
          </View>
        ) : null}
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
              style={({ pressed }) => [
                styles.option,
                pressed && !answered && { backgroundColor: colors.surfaceAlt },
                answered && isRight && { backgroundColor: colors.successSoft, borderColor: colors.success },
                answered && isChosen && !isRight && { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <View
                style={[
                  styles.letterBox,
                  { backgroundColor: line.soft },
                  answered && isRight && { backgroundColor: colors.success, borderColor: colors.success },
                  answered && isChosen && !isRight && { backgroundColor: colors.danger, borderColor: colors.danger },
                ]}
              >
                <Text style={[styles.letter, { color: line.text }, answered && (isRight || isChosen) && { color: colors.primaryText }]}>{LETTERS[i]}</Text>
              </View>
              <Text style={styles.optionText}>{opt}</Text>
            </Pressable>
          );
        })}
        {answered ? (
          <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
            <Coco mood={chosen === item.answerIndex ? 'happy' : 'thinking'} size={60} />
            <View style={{ flex: 1, gap: space.xs }}>
              <Body style={{ fontFamily: fonts.semibold, color: chosen === item.answerIndex ? colors.success : colors.danger }}>
                {chosen === item.answerIndex ? 'Correct!' : `Not quite. The answer is ${LETTERS[item.answerIndex]}.`}
              </Body>
              <Body>{item.explanation}</Body>
              {chosen !== item.answerIndex ? <Small>Added to your review deck.</Small> : null}
            </View>
          </View>
        ) : null}
      </Card>

      <Row>
        <Button skill={skill} label="Previous" variant="secondary" onPress={() => goTo(Math.max(0, index - 1))} disabled={index === 0} />
        <Button skill={skill} label="Next" onPress={() => goTo(Math.min(items.length - 1, index + 1))} disabled={index === items.length - 1} />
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
            <Button skill={skill} label="Back to levels" variant="secondary" onPress={() => router.back()} />
            <Button skill={skill} label="Review mistakes" onPress={() => router.push('/review')} />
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
    width: TOUCH,
    height: TOUCH,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: { color: colors.text, fontFamily: fonts.semibold },
  passage: { fontSize: font.large, lineHeight: lineHeight.large + 1, color: colors.text },
  gloss: { gap: space.xs, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: space.md },
  option: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space.md,
    minHeight: TOUCH + 8,
    backgroundColor: colors.card,
  },
  letterBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { ...weight.bold, color: colors.primary, fontSize: font.small },
  optionText: { flex: 1, fontSize: font.body, lineHeight: lineHeight.body, color: colors.text },
});
