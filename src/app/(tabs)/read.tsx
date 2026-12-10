import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { parseRuby, plainText, readingFor, shuffledOptions, type ReadingPassage, type ReadingQuestion } from '@core/index';

import { SpeakerHigh } from '@/components/icons';
import { Body, Button, Card, Chip, H2, Label, Row, Screen, Small, Title } from '@/components/ui';
import { speakText, stopSpeaking } from '@/lib/speech';
import { activeProfile, resultsFor } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, courseColors, font, fonts, lineHeight, radius, space } from '@/lib/theme';

const LETTERS = ['A', 'B', 'C', 'D'];
const NO_LINE_START = '、。，．！？」』）】ー';

export default function Read() {
  const { state } = useStore();
  const profile = activeProfile(state);
  if (!profile) return <Redirect href="/onboarding" />;
  if (profile.courseId !== 'ja') return <Redirect href="/" />;
  return <ReadingSet key={`${profile.id}:${profile.levelId}`} passages={readingFor(profile.levelId)} profileId={profile.id} />;
}

function ReadingSet({ passages, profileId }: { passages: ReadingPassage[]; profileId: string }) {
  const { state } = useStore();
  const done = resultsFor(state, profileId);
  const [index, setIndex] = useState(0);
  const passage = passages[index];
  return (
    <Screen>
      <Title>Read</Title>
      <Row>
        {passages.map((p, i) => (
          <Chip key={p.id} label={`${p.questions.every((q) => done.has(q.id)) ? '✓ ' : ''}${p.title}`} selected={i === index} onPress={() => setIndex(i)} />
        ))}
      </Row>
      {passage ? <Passage key={passage.id} passage={passage} profileId={profileId} /> : <Body muted>No texts at this level yet.</Body>}
    </Screen>
  );
}

/** Japanese text; with readings on, each word with furigana is drawn with its reading above. */
function RubyText({ text, readings }: { text: string; readings: boolean }) {
  if (!readings) return <Text style={styles.jp}>{plainText(text)}</Text>;
  // Japanese line-breaking rule: closing punctuation never starts a line, so it joins the cell before it.
  const cells: { base: string; ruby?: string }[] = [];
  for (const t of parseRuby(text)) {
    const pieces: { base: string; ruby?: string }[] = t.ruby ? [t] : [...t.base].map((ch) => ({ base: ch }));
    for (const piece of pieces) {
      const prev = cells[cells.length - 1];
      if (prev && !piece.ruby && NO_LINE_START.includes(piece.base)) prev.base += piece.base;
      else cells.push({ ...piece });
    }
  }
  return (
    <View style={styles.rubyWrap} accessible accessibilityLabel={plainText(text)}>
      {cells.map((c, i) => (
        <View key={i} style={styles.cell}>
          <Text style={styles.ruby}>{c.ruby ?? ' '}</Text>
          <Text style={styles.jp}>{c.base}</Text>
        </View>
      ))}
    </View>
  );
}

function Passage({ passage, profileId }: { passage: ReadingPassage; profileId: string }) {
  const { dispatch } = useStore();
  const ja = courseColors.ja;
  const [readings, setReadings] = useState(false);
  const [showWords, setShowWords] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showTranslation, setShowTranslation] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  const allAnswered = passage.questions.every((q) => answers[q.id] !== undefined);

  return (
    <>
      <Card>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <H2>{passage.title}</H2>
          <Button label="Read aloud" icon={SpeakerHigh} variant="ghost" onPress={() => speakText(plainText(passage.text), 'ja-JP', undefined, 0.9)} />
        </Row>
        <Row>
          <Chip label={readings ? 'Hide readings' : 'Show readings (furigana)'} selected={readings} onPress={() => setReadings((v) => !v)} />
          <Chip label={showWords ? 'Hide words' : 'Words to know'} selected={showWords} onPress={() => setShowWords((v) => !v)} />
        </Row>
        <RubyText text={passage.text} readings={readings} />
        {showWords ? (
          <View style={[styles.words, { backgroundColor: ja.soft }]}>
            {passage.glossary.map((g) => (
              <Small key={g.word}>
                <Small style={{ color: colors.text, fontFamily: fonts.semibold }}>
                  {g.word}（{g.reading}）
                </Small>
                : {g.meaning}
              </Small>
            ))}
          </View>
        ) : null}
      </Card>

      {passage.questions.map((q, n) => (
        <QuestionCard
          key={q.id}
          n={n + 1}
          q={q}
          chosen={answers[q.id]}
          onChoose={(i, correct) => {
            setAnswers((a) => ({ ...a, [q.id]: i }));
            dispatch({ type: 'recordResult', result: { profileId, itemId: q.id, correct, at: new Date().toISOString() } });
          }}
        />
      ))}

      {allAnswered ? (
        <Card>
          <Chip label={showTranslation ? 'Hide translation' : 'Show English translation'} selected={showTranslation} onPress={() => setShowTranslation((v) => !v)} />
          {showTranslation ? <Body>{passage.translation}</Body> : null}
        </Card>
      ) : (
        <Small>Answer the questions to unlock the English translation.</Small>
      )}
    </>
  );
}

function QuestionCard({ n, q, chosen, onChoose }: { n: number; q: ReadingQuestion; chosen: number | undefined; onChoose: (i: number, correct: boolean) => void }) {
  const { options, answerIndex } = shuffledOptions(q);
  const answered = chosen !== undefined;
  return (
    <Card>
      <Label>Question {n}</Label>
      <Body>{q.question}</Body>
      <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
        {options.map((opt, i) => {
          const isRight = i === answerIndex;
          const isChosen = i === chosen;
          return (
            <Pressable
              key={opt}
              onPress={() => !answered && onChoose(i, i === answerIndex)}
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
      </View>
      {answered ? (
        <Body style={{ fontFamily: fonts.semibold, color: chosen === answerIndex ? colors.success : colors.danger }}>
          {chosen === answerIndex ? 'Correct!' : `Not quite. The answer is ${LETTERS[answerIndex]}.`}
        </Body>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  jp: { fontSize: font.large + 2, lineHeight: lineHeight.large + 12, color: colors.text, fontFamily: fonts.regular },
  rubyWrap: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.xs },
  cell: { alignItems: 'center' },
  ruby: { fontSize: 10, lineHeight: 12, color: colors.muted },
  words: { borderRadius: radius.md, padding: space.md, gap: space.xs },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  letter: { width: 22, fontFamily: fonts.bold, color: colors.muted },
  optionText: { flex: 1, fontSize: font.body, lineHeight: lineHeight.body, color: colors.text, fontFamily: fonts.regular },
});
