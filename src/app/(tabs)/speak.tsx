import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';

import { COURSES, FREE_TALK_ID, scenariosFor, type ConversationCourse } from '@core/index';

import { Coco } from '@/components/coco';
import { ChatsCircle, Eye, GraduationCap, Microphone, PaperPlaneRight, SpeakerHigh, Stop } from '@/components/icons';
import { Body, Button, Card, Chip, ErrorText, H2, IconButton, Label, Row, Screen, Small, Title } from '@/components/ui';
import { backendConfigured, callFunction } from '@/lib/backend';
import { speakText, startWebRecognition, stopSpeaking, webRecognitionAvailable } from '@/lib/speech';
import { activeProfile, type Profile } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, courseColors, font, fonts, lineHeight, radius, space, TOUCH } from '@/lib/theme';

type Correction = { learner_text: string; corrected: string; explanation_en: string };
type Turn = { speaker: 'partner' | 'learner'; text: string; en?: string; correction?: Correction | null };
type Reply = { reply: string; reply_en: string; correction: Correction | null };

export default function Speak() {
  const { state } = useStore();
  const profile = activeProfile(state);
  if (!profile) return <Redirect href="/onboarding" />;
  if (profile.courseId !== 'ja' && profile.courseId !== 'es') return <Redirect href="/" />;
  if (profile.courseId === 'es' && profile.levelId === 'starter') return <StarterSpeak />;
  // A different learner or level starts a fresh conversation (remount).
  return <Conversation key={`${profile.id}:${profile.levelId}`} profile={profile} courseId={profile.courseId} voiceOn={state.voiceOn} />;
}

/** Starter learners speak inside the guided lessons; free conversation starts at A1. */
function StarterSpeak() {
  return (
    <Screen>
      <Title>Speak</Title>
      <Card>
        <H2>Start with guided speaking</H2>
        <Body>
          At Starter level you practise speaking inside the lessons: you hear a question, choose your reply and say it out loud.
          Conversations with the AI partner open at A1.
        </Body>
        <Button label="Open the lessons" icon={GraduationCap} onPress={() => router.push('/learn')} />
      </Card>
    </Screen>
  );
}

function Conversation({ profile, courseId, voiceOn }: { profile: Profile; courseId: ConversationCourse; voiceOn: boolean }) {
  const [scenarioId, setScenarioId] = useState<string>(FREE_TALK_ID);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shownEn, setShownEn] = useState<Set<number>>(new Set());
  const [listening, setListening] = useState(false);
  const stopMic = useRef<(() => void) | null>(null);
  const scroll = useRef<ScrollViewInstance | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  const course = COURSES[courseId];
  const tint = courseColors[courseId];
  const scenarios = scenariosFor(courseId, profile.levelId, course.levels);
  const scenario = scenarios.find((s) => s.id === scenarioId);

  async function ask(next: Turn[]) {
    setBusy(true);
    setError(null);
    const result = await callFunction<Reply>('partner-turn', {
      courseId,
      levelId: profile.levelId,
      scenarioId,
      turns: next.map(({ speaker, text }) => ({ speaker, text })),
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    const { reply, reply_en, correction } = result.data;
    const withCorrection = next.map((t, i) => (i === next.length - 1 && t.speaker === 'learner' ? { ...t, correction } : t));
    setTurns([...withCorrection, { speaker: 'partner', text: reply, en: reply_en }]);
    if (voiceOn) speakText(reply, course.locale);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  }

  function send() {
    const text = draft.trim();
    if (!text || busy) return;
    stopMic.current?.();
    setDraft('');
    const next = [...turns, { speaker: 'learner' as const, text }];
    setTurns(next);
    void ask(next);
  }

  function toggleMic() {
    if (listening) {
      stopMic.current?.();
      return;
    }
    stopSpeaking();
    const stop = startWebRecognition(course.locale, {
      onText: setDraft,
      onEnd: () => {
        setListening(false);
        stopMic.current = null;
      },
      onError: (message) => setError(message),
    });
    if (stop) {
      stopMic.current = stop;
      setListening(true);
    }
  }

  const started = turns.length > 0;
  return (
    <Screen scroll={false}>
      <Title>Speak</Title>
      {!started ? (
        <Card>
          <H2>Choose a situation</H2>
          <Row>
            <Chip label="Free conversation" selected={scenarioId === FREE_TALK_ID} onPress={() => setScenarioId(FREE_TALK_ID)} />
            {scenarios.map((s) => (
              <Chip key={s.id} label={s.title} selected={s.id === scenarioId} onPress={() => setScenarioId(s.id)} />
            ))}
          </Row>
          <Small>{scenario ? scenario.setup : 'Talk about anything you like; your partner follows your lead.'}</Small>
          {!backendConfigured ? <Small>The AI partner needs the server, which is not set up in this build.</Small> : null}
          <Button label="Start the conversation" icon={ChatsCircle} onPress={() => void ask([])} loading={busy} disabled={!backendConfigured} />
          {error ? <ErrorText>{error}</ErrorText> : null}
        </Card>
      ) : (
        <>
          <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ gap: space.md, paddingBottom: space.md }}>
            {turns.map((t, i) =>
              t.speaker === 'partner' ? (
                <View key={i} style={[styles.bubble, styles.partner]}>
                  <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                    <Label>Partner</Label>
                    <Row style={{ gap: 0 }}>
                      <IconButton icon={Eye} label="Show English" active={shownEn.has(i)} onPress={() => setShownEn((s) => new Set(s.has(i) ? [...s].filter((x) => x !== i) : [...s, i]))} />
                      <IconButton icon={SpeakerHigh} label="Play this line" onPress={() => speakText(t.text, course.locale)} />
                    </Row>
                  </Row>
                  <Text style={styles.text}>{t.text}</Text>
                  {shownEn.has(i) && t.en ? <Small>{t.en}</Small> : null}
                </View>
              ) : (
                <View key={i} style={{ gap: space.xs, alignSelf: 'flex-end', maxWidth: '88%' }}>
                  <View style={[styles.bubble, { backgroundColor: tint.fill }]}>
                    <Text style={[styles.text, { color: tint.onFill }]}>{t.text}</Text>
                  </View>
                  {t.correction ? (
                    <View style={styles.correction}>
                      <Small style={{ color: colors.success, fontFamily: fonts.semibold }}>Better: {t.correction.corrected}</Small>
                      <Small>{t.correction.explanation_en}</Small>
                    </View>
                  ) : null}
                </View>
              ),
            )}
            {busy ? (
              <Row>
                <Coco mood="thinking" size={40} />
                <Small>Your partner is replying…</Small>
              </Row>
            ) : null}
          </ScrollView>
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Card style={{ gap: space.sm }}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={courseId === 'ja' ? '日本語で答えてください…' : 'Responde en español…'}
              placeholderTextColor={colors.subtle}
              accessibilityLabel="Your answer"
              multiline
              style={styles.input}
            />
            <Row>
              {webRecognitionAvailable() ? (
                <Button label={listening ? 'Stop' : 'Speak'} icon={listening ? Stop : Microphone} variant={listening ? 'danger' : 'secondary'} onPress={toggleMic} />
              ) : null}
              <Button label="Send" icon={PaperPlaneRight} onPress={send} disabled={!draft.trim() || busy} />
              <Button
                label="New conversation"
                variant="ghost"
                onPress={() => {
                  stopSpeaking();
                  setTurns([]);
                  setShownEn(new Set());
                  setError(null);
                }}
              />
            </Row>
            {!webRecognitionAvailable() ? <Body muted>Voice input works in Chrome and Edge; you can always type.</Body> : null}
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bubble: { borderRadius: radius.lg, padding: space.md, gap: space.xs },
  partner: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignSelf: 'flex-start', maxWidth: '92%' },
  text: { fontSize: font.large, lineHeight: lineHeight.large + 6, color: colors.text, fontFamily: fonts.regular },
  correction: { backgroundColor: colors.successSoft, borderRadius: radius.md, padding: space.sm, gap: 2 },
  input: {
    minHeight: TOUCH * 1.6,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.large,
    lineHeight: lineHeight.large,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.card,
  },
});
