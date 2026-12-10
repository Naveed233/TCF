import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { shuffledOptions, type V2ListeningItem } from '@core/index';

import { Coco } from '@/components/coco';
import { PersonSimpleWalk, Play } from '@/components/icons';
import { Badge, Body, Button, Card, Chip, H2, Label, Row, Small } from '@/components/ui';
import { WordList } from '@/components/word-list';
import { useListeningAudio } from '@/lib/audio';
import { speakText, stopSpeaking } from '@/lib/speech';
import { colors, font, fonts, lineHeight, radius, space } from '@/lib/theme';

const LETTERS = ['A', 'B', 'C', 'D'];

/**
 * One recording with its question. Scaffolds fade by level: key words before listening, and at
 * the lowest levels the text can be shown before answering. The translation always waits for an
 * answer, so it never gives the answer away.
 */
export function ListeningQuestion({
  item,
  locale,
  tint,
  showWords,
  textBeforeAnswer,
  textOpen = false,
  onAnswered,
}: {
  item: V2ListeningItem;
  locale: string;
  tint: { text: string; soft: string };
  showWords: boolean;
  textBeforeAnswer: boolean;
  textOpen?: boolean;
  onAnswered: (correct: boolean) => void;
}) {
  const audio = useListeningAudio(item.id);
  const { options, answerIndex } = shuffledOptions(item);
  const [plays, setPlays] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [showText, setShowText] = useState(textOpen);
  useEffect(() => () => stopSpeaking(), []);
  const answered = chosen !== null;
  const canShowText = answered || textBeforeAnswer;
  const script = item.lines.map((l) => l.text).join(' ');

  function listen(rate: number) {
    setPlays((p) => p + 1);
    if (audio.state === 'ready') audio.play(rate);
    else speakText(script, locale, undefined, rate < 1 ? 0.7 : 0.95);
  }

  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <H2>{item.title}</H2>
        <Badge label={item.lines.length > 1 ? 'Dialogue' : 'Announcement'} />
      </Row>
      {showWords ? (
        <View style={{ gap: space.xs }}>
          <Label>Key words</Label>
          <Small>Tap a word to hear it.</Small>
          <WordList words={item.words} locale={locale} />
        </View>
      ) : null}
      <Row>
        <Button label={plays === 0 ? 'Listen' : 'Listen again'} icon={Play} loading={audio.state === 'loading'} onPress={() => listen(1)} />
        <Button label="Slower" icon={PersonSimpleWalk} variant="ghost" disabled={audio.state === 'loading'} onPress={() => listen(0.75)} />
      </Row>
      {audio.state === 'ready' ? <Small>Natural voices, AI-generated.</Small> : null}
      {audio.state === 'failed' ? <Small>Natural voices not available right now. Using the voice built into your device.</Small> : null}

      {canShowText ? <Chip label={showText ? 'Hide transcript' : 'Show transcript'} selected={showText} onPress={() => setShowText((v) => !v)} /> : null}
      {canShowText && showText ? (
        <View style={styles.transcript}>
          {item.lines.map((l, i) => (
            <Text key={i} style={styles.line}>
              {item.lines.length > 1 ? (l.voice === 'female' ? 'A: ' : 'B: ') : ''}
              {l.text}
            </Text>
          ))}
          {answered ? <Small>{item.translation}</Small> : null}
        </View>
      ) : null}

      <Body>{item.question}</Body>
      <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
        {options.map((opt, i) => {
          const isRight = i === answerIndex;
          const isChosen = i === chosen;
          return (
            <Pressable
              key={opt}
              onPress={() => {
                if (answered) return;
                setChosen(i);
                onAnswered(i === answerIndex);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: isChosen, disabled: answered }}
              style={[
                styles.option,
                answered && isRight && { backgroundColor: colors.successSoft, borderColor: colors.success },
                answered && isChosen && !isRight && { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <View style={[styles.letter, { backgroundColor: tint.soft }]}>
                <Text style={[styles.letterText, { color: tint.text }]}>{LETTERS[i]}</Text>
              </View>
              <Text style={styles.optionText}>{opt}</Text>
            </Pressable>
          );
        })}
      </View>

      {answered ? (
        <Row style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <Coco mood={chosen === answerIndex ? 'happy' : 'thinking'} size={56} />
          <View style={{ flex: 1, gap: space.xs }}>
            <Body style={{ fontFamily: fonts.semibold, color: chosen === answerIndex ? colors.success : colors.danger }}>
              {chosen === answerIndex ? 'Correct!' : `Not quite. The answer is ${LETTERS[answerIndex]}.`}
            </Body>
            <Small>{item.explanation}</Small>
          </View>
        </Row>
      ) : (
        <Small>{textBeforeAnswer ? 'Stuck? Show the transcript and listen again.' : 'Answer first; the transcript unlocks after you answer.'}</Small>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  letter: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  letterText: { fontFamily: fonts.bold, fontSize: font.small },
  optionText: { flex: 1, fontSize: font.body, lineHeight: lineHeight.body, color: colors.text, fontFamily: fonts.regular },
  transcript: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: space.md, gap: space.sm },
  line: { fontSize: font.large, lineHeight: lineHeight.large + 6, color: colors.text, fontFamily: fonts.regular },
});
