import { Redirect } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { checkSpoken, COURSES, LISTENING, shuffledChoices, STARTER_LESSONS, type GuidedReply, type Lesson } from '@core/index';

import { CocoSays } from '@/components/coco';
import { ArrowRight, Eye, Microphone, SpeakerHigh, Stop } from '@/components/icons';
import { ListeningQuestion } from '@/components/listening-question';
import { Body, Button, Card, Chip, ErrorText, H2, IconButton, Label, ProgressBar, Row, Screen, Small, Title } from '@/components/ui';
import { WordList } from '@/components/word-list';
import { speakText, startWebRecognition, stopSpeaking, webRecognitionAvailable } from '@/lib/speech';
import { activeProfile, resultsFor } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, courseColors, font, fonts, lineHeight, radius, space } from '@/lib/theme';

const LOCALE = COURSES.es.locale;
const STEPS = ['Words', 'Phrases', 'Listen', 'Your turn'] as const;
/** Slow device voice for single words and phrases. */
const SLOW = 0.8;

export default function Learn() {
  const { state } = useStore();
  const profile = activeProfile(state);
  if (!profile) return <Redirect href="/onboarding" />;
  if (profile.courseId !== 'es') return <Redirect href="/" />;
  return <Lessons key={profile.id} profileId={profile.id} voiceOn={state.voiceOn} />;
}

function Lessons({ profileId, voiceOn }: { profileId: string; voiceOn: boolean }) {
  const { state } = useStore();
  const done = resultsFor(state, profileId);
  // Open the first lesson not done yet.
  const [index, setIndex] = useState(() => Math.max(0, STARTER_LESSONS.findIndex((l) => !done.has(l.id))));
  const lesson = STARTER_LESSONS[index]!;
  return (
    <Screen>
      <Title>Learn</Title>
      <Small>Starter lessons for Spanish from Spain: short, guided steps. Do them in order.</Small>
      <Row>
        {STARTER_LESSONS.map((l, i) => (
          <Chip key={l.id} label={`${done.has(l.id) ? '✓ ' : ''}${l.number}. ${l.title}`} selected={i === index} onPress={() => setIndex(i)} />
        ))}
      </Row>
      <LessonRunner
        key={lesson.id}
        lesson={lesson}
        profileId={profileId}
        voiceOn={voiceOn}
        onNext={index < STARTER_LESSONS.length - 1 ? () => setIndex(index + 1) : undefined}
      />
    </Screen>
  );
}

function LessonRunner({ lesson, profileId, voiceOn, onNext }: { lesson: Lesson; profileId: string; voiceOn: boolean; onNext?: () => void }) {
  const { dispatch } = useStore();
  const [step, setStep] = useState(0);
  const [heardDialogue, setHeardDialogue] = useState(false);
  const [replyIndex, setReplyIndex] = useState(0);
  const [firstTry, setFirstTry] = useState<boolean[]>([]);
  const item = LISTENING.find((i) => i.id === lesson.dialogueId)!;
  useEffect(() => () => stopSpeaking(), []);

  function record(itemId: string, correct: boolean) {
    dispatch({ type: 'recordResult', result: { profileId, itemId, correct, at: new Date().toISOString() } });
  }

  function finishReply(rightFirstTime: boolean) {
    const all = [...firstTry, rightFirstTime];
    setFirstTry(all);
    if (replyIndex < lesson.replies.length - 1) {
      setReplyIndex(replyIndex + 1);
      return;
    }
    record(lesson.id, all.every(Boolean));
    setStep(STEPS.length);
  }

  function restart() {
    stopSpeaking();
    setStep(0);
    setHeardDialogue(false);
    setReplyIndex(0);
    setFirstTry([]);
  }

  const next = (label: string) => <Button label={label} icon={ArrowRight} onPress={() => setStep(step + 1)} />;

  return (
    <View style={{ gap: space.lg }}>
      <Card>
        <H2>{`${lesson.number}. ${lesson.title}`}</H2>
        <Small>{`Goal: ${lesson.goal}`}</Small>
        {step < STEPS.length ? (
          <>
            <Label>{`Step ${step + 1} of ${STEPS.length} · ${STEPS[step]}`}</Label>
            <ProgressBar value={(step + 1) / STEPS.length} color={courseColors.es.text} />
          </>
        ) : null}
      </Card>

      {step === 0 ? (
        <Card>
          <Body>Tap each word, listen, and say it after the voice.</Body>
          <WordList words={item.words} locale={LOCALE} />
          {next('Next: phrases')}
        </Card>
      ) : null}

      {step === 1 ? (
        <Card>
          <Body>Useful phrases. Tap to hear, then say them out loud.</Body>
          <View style={{ gap: space.xs }}>
            {lesson.phrases.map((p) => (
              <Pressable
                key={p.text}
                accessibilityRole="button"
                accessibilityLabel={`Hear ${p.text}`}
                onPress={() => speakText(p.text, LOCALE, undefined, SLOW)}
                style={({ pressed }) => [styles.phrase, pressed && { backgroundColor: colors.surfaceAlt }]}
              >
                <SpeakerHigh size={18} color={colors.muted} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.big}>{p.text}</Text>
                  <Small>{p.en}</Small>
                </View>
              </Pressable>
            ))}
          </View>
          {next('Next: listen')}
        </Card>
      ) : null}

      {step === 2 ? (
        <>
          <Body>Listen to the dialogue. The text is there to help you; hide it when you feel ready.</Body>
          <ListeningQuestion
            item={item}
            locale={LOCALE}
            tint={courseColors.es}
            showWords={false}
            textBeforeAnswer
            textOpen
            onAnswered={(correct) => {
              record(item.id, correct);
              setHeardDialogue(true);
            }}
          />
          {heardDialogue ? next('Next: your turn') : <Small>Answer the question to go on.</Small>}
        </>
      ) : null}

      {step === 3 ? (
        <ReplyPractice
          key={replyIndex}
          lessonId={lesson.id}
          index={replyIndex}
          total={lesson.replies.length}
          reply={lesson.replies[replyIndex]!}
          voiceOn={voiceOn}
          onDone={finishReply}
        />
      ) : null}

      {step === STEPS.length ? (
        <Card>
          <CocoSays mood="happy" line="¡Muy bien!" en="Very good!" size={72} />
          <Body>{`Lesson ${lesson.number} done.`}</Body>
          {onNext ? (
            <Button label="Next lesson" icon={ArrowRight} onPress={onNext} />
          ) : (
            <Body>That was the last Starter lesson. When you feel ready, switch your level to A1 on Home.</Body>
          )}
          <Button label="Do this lesson again" variant="ghost" onPress={restart} />
        </Card>
      ) : null}
    </View>
  );
}

/** The other person speaks; the learner picks the reply that fits, then says it out loud. */
function ReplyPractice({
  lessonId,
  index,
  total,
  reply,
  voiceOn,
  onDone,
}: {
  lessonId: string;
  index: number;
  total: number;
  reply: GuidedReply;
  voiceOn: boolean;
  onDone: (rightFirstTime: boolean) => void;
}) {
  const { order, answerIndex } = shuffledChoices(lessonId, index, reply);
  const [wrong, setWrong] = useState<number[]>([]);
  const [right, setRight] = useState(false);
  const [showEn, setShowEn] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const stopMic = useRef<(() => void) | null>(null);
  const target = reply.choices[reply.answerIndex];

  useEffect(() => {
    if (voiceOn) speakText(reply.prompt, LOCALE, undefined, SLOW);
    return () => {
      stopMic.current?.();
      stopSpeaking();
    };
  }, [voiceOn, reply.prompt]);

  function choose(pos: number) {
    if (right || wrong.includes(pos)) return;
    if (pos === answerIndex) setRight(true);
    else setWrong([...wrong, pos]);
  }

  function toggleMic() {
    if (listening) {
      stopMic.current?.();
      return;
    }
    stopSpeaking();
    setHeard('');
    setMicError(null);
    const stop = startWebRecognition(LOCALE, {
      onText: setHeard,
      onEnd: () => {
        setListening(false);
        stopMic.current = null;
      },
      onError: setMicError,
    });
    if (stop) {
      stopMic.current = stop;
      setListening(true);
    }
  }

  const result = !listening && heard ? checkSpoken(target, heard) : null;
  return (
    <Card>
      <Label>{`Reply ${index + 1} of ${total}`}</Label>
      <Small>They say:</Small>
      <Row style={{ flexWrap: 'nowrap', justifyContent: 'space-between' }}>
        <Text style={[styles.big, { flex: 1 }]}>{reply.prompt}</Text>
        <Row style={{ gap: 0, flexWrap: 'nowrap' }}>
          <IconButton icon={SpeakerHigh} label="Hear it again" onPress={() => speakText(reply.prompt, LOCALE, undefined, SLOW)} />
          <IconButton icon={Eye} label="Show English" active={showEn} onPress={() => setShowEn((v) => !v)} />
        </Row>
      </Row>
      {showEn ? <Small>{reply.promptEn}</Small> : null}

      <Body>Choose your reply:</Body>
      <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
        {order.map((k, pos) => {
          const isWrong = wrong.includes(pos);
          const isRight = right && pos === answerIndex;
          return (
            <Pressable
              key={k}
              onPress={() => choose(pos)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isRight || isWrong, disabled: right || isWrong }}
              style={[
                styles.choice,
                isRight && { backgroundColor: colors.successSoft, borderColor: colors.success },
                isWrong && { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <Text style={styles.choiceText}>{reply.choices[k]}</Text>
              {showEn ? <Small>{reply.choicesEn[k]}</Small> : null}
            </Pressable>
          );
        })}
      </View>
      {wrong.length && !right ? <Small>Not that one. Listen again and try another reply.</Small> : null}

      {right ? (
        <View style={{ gap: space.md }}>
          <View style={styles.tip}>
            <Body style={{ fontFamily: fonts.semibold, color: colors.success }}>Yes!</Body>
            <Small>{reply.tip}</Small>
          </View>
          <Label>Now say it</Label>
          <Row style={{ flexWrap: 'nowrap', justifyContent: 'space-between' }}>
            <Text style={[styles.big, { flex: 1 }]}>{target}</Text>
            <IconButton icon={SpeakerHigh} label="Hear the reply" onPress={() => speakText(target, LOCALE, undefined, SLOW)} />
          </Row>
          {webRecognitionAvailable() ? (
            <>
              <Row>
                <Button label={listening ? 'Stop' : 'Say it'} icon={listening ? Stop : Microphone} variant={listening ? 'danger' : 'secondary'} onPress={toggleMic} />
              </Row>
              {heard ? <Small>{`I heard: “${heard}”`}</Small> : null}
              {result ? (
                <Body style={{ fontFamily: fonts.semibold, color: result.ok ? colors.success : colors.danger }}>
                  {result.ok ? '¡Muy bien! That sounded right.' : 'Almost. Listen to the reply again and try once more.'}
                </Body>
              ) : null}
              {micError ? <ErrorText>{micError}</ErrorText> : null}
            </>
          ) : (
            <Small>Say it out loud two or three times. (Voice checking works in Chrome and Edge.)</Small>
          )}
          <Button label={index < total - 1 ? 'Next reply' : 'Finish the lesson'} icon={ArrowRight} onPress={() => onDone(wrong.length === 0)} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  big: { fontSize: font.large, lineHeight: lineHeight.large + 4, color: colors.text, fontFamily: fonts.semibold },
  phrase: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: radius.md, minHeight: 44 },
  choice: { padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, gap: space.xxs },
  choiceText: { fontSize: font.large, lineHeight: lineHeight.large, color: colors.text, fontFamily: fonts.regular },
  tip: { backgroundColor: colors.successSoft, borderRadius: radius.md, padding: space.md, gap: space.xxs },
});
