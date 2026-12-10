import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';

import {
  afterDirective,
  examinerProfile,
  formatSeconds,
  nextDirective,
  scriptedLine,
  speakingPrompt,
  speakingTiming,
  type Directive,
  type ExamTurn,
  type SpeakingPrompt,
} from '@core/index';

import { Eye, EyeSlash, Microphone, PaperPlaneRight, Pause, Play, SpeakerHigh, SpeakerSlash, Stop, Timer } from '@/components/icons';
import { Badge, Body, Button, Card, Chip, ErrorText, FadeIn, H2, IconButton, Row, Screen, Small } from '@/components/ui';
import { callFunction } from '@/lib/backend';
import { speakFrench, startWebRecognition, stopSpeaking, webRecognitionAvailable } from '@/lib/speech';
import type { SpeakingSession } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, font, lineHeight, radius, skillColors, space, weight } from '@/lib/theme';
import { useCountdown, useElapsed } from '@/lib/useTimer';

function toRequest(d: Directive, prompt: SpeakingPrompt) {
  switch (d.kind) {
    case 'follow-up':
      return { kind: d.kind, focus: d.focus };
    case 'twist':
      return { kind: d.kind, twistId: d.twistId };
    case 'challenge':
      return { kind: d.kind, followUpIndex: prompt.followUps.indexOf(d.followUp) };
    default:
      return { kind: d.kind };
  }
}

export default function ExaminerSession() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const session = state.speaking.find((s) => s.id === id);

  const prompt = session ? speakingPrompt(session.promptId) : undefined;
  const profile = session?.profileId ? examinerProfile(session.profileId) : undefined;
  const timing = session ? speakingTiming(session.task) : { prepSeconds: 0, talkSeconds: 0 };

  // The talk phase starts on a button press (browsers only allow speech after a user gesture).
  const [talkStart, setTalkStart] = useState<number | null>(() =>
    session && session.turns.length > 0 ? Date.parse(session.startedAt) : null,
  );
  const prep = useCountdown(timing.prepSeconds, () => startTalk());
  const elapsed = useElapsed(talkStart);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showText, setShowText] = useState(true);
  const [showHelp, setShowHelp] = useState(true);
  const [listening, setListening] = useState<null | (() => void)>(null);
  const examinerDoneAt = useRef<number | null>(null);
  const firstInputAt = useRef<number | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  const save = useCallback((s: SpeakingSession) => dispatch({ type: 'upsertSession', session: s }), [dispatch]);

  const examinerMove = useCallback(
    async (current: SpeakingSession, turns: ExamTurn[], forceClose = false) => {
      if (!prompt || !profile) return;
      const directive: Directive = forceClose
        ? { kind: 'close' }
        : nextDirective({
            task: current.task,
            profile,
            prompt,
            turns,
            elapsedSeconds: talkStart ? (Date.now() - talkStart) / 1000 : 0,
            firedTwistIds: current.firedTwistIds,
            challengesUsed: current.challengesUsed,
          });
      setBusy(true);
      setError(null);
      let line: string | null;
      let offline = current.offline;
      const examinerTurns = turns.filter((t) => t.speaker === 'examiner').length;
      if (offline) {
        line = scriptedLine(directive, prompt, examinerTurns);
        if (!line) setError('This move needs the AI server. End the session to see your review.');
      } else {
        const result = await callFunction<{ utterance: string }>('examiner-turn', {
          task: current.task,
          promptId: prompt.id,
          profileId: profile.id,
          turns: turns.map(({ speaker, text }) => ({ speaker, text })),
          directive: toRequest(directive, prompt),
        });
        if (result.ok) {
          line = result.data.utterance;
        } else {
          // Degrade gracefully: tasks 1 and 3 continue with the fixed questions.
          line = scriptedLine(directive, prompt, examinerTurns);
          if (line) {
            offline = true;
            setError(null);
            setNotice(`AI examiner unavailable (${result.error.message}) Continuing with fixed questions.`);
          } else {
            setError(result.error.message);
          }
        }
      }
      setBusy(false);
      if (!line) {
        save({ ...current, turns });
        return;
      }
      const nextState = afterDirective({ firedTwistIds: current.firedTwistIds, challengesUsed: current.challengesUsed }, directive);
      const now = new Date().toISOString();
      save({
        ...current,
        ...nextState,
        offline,
        turns: [...turns, { speaker: 'examiner', text: line, at: now }],
        endedAt: directive.kind === 'close' ? now : null,
      });
      firstInputAt.current = null;
      examinerDoneAt.current = null;
      if (state.voiceOn) speakFrench(line, () => (examinerDoneAt.current = Date.now()));
      else examinerDoneAt.current = Date.now();
    },
    [prompt, profile, talkStart, save, state.voiceOn],
  );

  useEffect(() => () => stopSpeaking(), []);

  // When talk time runs out, the examiner closes the conversation (timer callback, not render).
  const latest = useRef({ session, busy });
  useEffect(() => {
    latest.current = { session, busy };
  });
  useEffect(() => {
    if (talkStart === null) return;
    const ms = talkStart + timing.talkSeconds * 1000 - Date.now();
    const timer = setTimeout(() => {
      const { session: s, busy: b } = latest.current;
      if (s && !s.endedAt && !b) void examinerMove(s, s.turns, true);
    }, Math.max(0, ms));
    return () => clearTimeout(timer);
  }, [talkStart, timing.talkSeconds, examinerMove]);

  if (!session || !prompt || !profile) {
    return (
      <Screen>
        <ErrorText>Session not found.</ErrorText>
      </Screen>
    );
  }

  const ended = Boolean(session.endedAt);
  const remaining = Math.max(0, timing.talkSeconds - elapsed);

  function startTalk() {
    if (!session || talkStart !== null) return;
    const now = Date.now();
    const started = { ...session, startedAt: new Date(now).toISOString() };
    setTalkStart(now);
    save(started);
    void examinerMove(started, []);
  }

  function onType(text: string) {
    if (firstInputAt.current === null && text.length > 0) firstInputAt.current = Date.now();
    setInput(text);
  }

  async function send() {
    const text = input.trim();
    const current = session;
    if (!text || !current || busy) return;
    listening?.();
    setListening(null);
    stopSpeaking();
    const delay = examinerDoneAt.current && firstInputAt.current ? Math.max(0, firstInputAt.current - examinerDoneAt.current) : null;
    const turns: ExamTurn[] = [...current.turns, { speaker: 'learner', text, at: new Date().toISOString(), responseDelayMs: delay }];
    setInput('');
    save({ ...current, turns });
    await examinerMove(current, turns);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 100);
  }

  function toggleMic() {
    if (listening) {
      listening();
      setListening(null);
      return;
    }
    if (firstInputAt.current === null) firstInputAt.current = Date.now();
    stopSpeaking();
    const stop = startWebRecognition({
      onText: (t) => setInput(t),
      onEnd: () => setListening(null),
      onError: (m) => setError(m),
    });
    if (stop) setListening(() => stop);
  }

  function endNow() {
    stopSpeaking();
    const current = session;
    if (!current) return;
    save({ ...current, endedAt: current.endedAt ?? new Date().toISOString() });
    router.replace({ pathname: '/speaking/review/[id]', params: { id: current.id } });
  }

  // Before the talk: preparation (task 2) or a short intro (tasks 1 and 3).
  if (talkStart === null) {
    const hasPrep = timing.prepSeconds > 0;
    return (
      <Screen>
        <Stack.Screen options={{ title: hasPrep ? `Task ${session.task} · preparation` : `Task ${session.task} · ${profile.name}` }} />
        <Card tone="primary">
          <H2>{hasPrep ? `Preparation · ${formatSeconds(prep.remaining)}` : `Task ${session.task} · ${formatSeconds(timing.talkSeconds)}`}</H2>
          <Body>{prompt.prompt_fr}</Body>
          <Small>{prompt.prompt_en}</Small>
        </Card>
        {prompt.suggestedQuestions.length ? (
          <Card>
            <H2>Questions you could ask</H2>
            {prompt.suggestedQuestions.map((q) => (
              <Row key={q} style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <View style={styles.bullet} />
                <Body style={{ flex: 1 }}>{q}</Body>
              </Row>
            ))}
            <Small>Prepare your own too: the examiner will add surprises.</Small>
          </Card>
        ) : null}
        <Card>
          <Small>
            {profile.name}: {profile.description}
          </Small>
          <Small>Answer in full sentences. The examiner speaks French only and never corrects you during the conversation.</Small>
        </Card>
        <Row>
          {hasPrep ? (
            prep.running ? (
              <Button skill="EO" label="Pause" icon={Pause} variant="secondary" onPress={prep.pause} />
            ) : (
              <Button skill="EO" label="Start preparation timer" icon={Timer} variant="secondary" onPress={prep.start} />
            )
          ) : null}
          <Button skill="EO" label={hasPrep ? "I'm ready, start talking" : 'Start the conversation'} icon={Play} onPress={startTalk} loading={busy} />
        </Row>
        {error ? <ErrorText>{error}</ErrorText> : null}
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <Stack.Screen
        options={{
          title: `Task ${session.task} · ${profile.name}`,
          headerRight: () => (
            <View style={[styles.timer, remaining < 30 && { backgroundColor: colors.dangerSoft }]} accessibilityLabel={`Time left ${formatSeconds(remaining)}`}>
              <Timer size={16} color={remaining < 30 ? colors.danger : colors.muted} />
              <Text style={[styles.timerText, remaining < 30 && { color: colors.danger }]}>{formatSeconds(remaining)}</Text>
            </View>
          ),
        }}
      />
      <Row>
        <Chip skill="EO"
          label={showText ? 'Hide examiner text' : 'Show examiner text'}
          icon={showText ? EyeSlash : Eye}
          selected={!showText}
          onPress={() => setShowText((v) => !v)}
        />
        <Chip skill="EO"
          label={state.voiceOn ? 'Voice on' : 'Voice off'}
          icon={state.voiceOn ? SpeakerHigh : SpeakerSlash}
          selected={state.voiceOn}
          onPress={() => dispatch({ type: 'setVoice', on: !state.voiceOn })}
        />
        {session.offline ? <Badge label="Offline examiner" tone="warning" /> : null}
      </Row>
      {notice ? <Small>{notice}</Small> : null}
      {session.task === 2 ? (
        <Row>
          <Chip skill="EO" label={showHelp ? 'Hide help' : 'Show help'} onPress={() => setShowHelp((v) => !v)} />
        </Row>
      ) : null}
      {session.task === 2 && showHelp ? <Small>{prompt.prompt_fr}</Small> : null}

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ gap: space.md, paddingVertical: space.sm }}>
        {session.turns.map((t, i) =>
          t.speaker === 'examiner' ? (
            <FadeIn key={i} style={[styles.bubble, styles.examiner]}>
              <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                <Text style={styles.who}>Examinateur</Text>
                <View style={{ margin: -space.sm }}>
                  <IconButton icon={SpeakerHigh} label="Play this line" size={18} onPress={() => speakFrench(t.text)} />
                </View>
              </Row>
              <Text style={styles.bubbleText}>{!showText ? '• • •' : t.text}</Text>
            </FadeIn>
          ) : (
            <FadeIn key={i} style={[styles.bubble, styles.learner]}>
              <Text style={[styles.who, { color: colors.learnerMuted }]}>Vous</Text>
              <Text style={[styles.bubbleText, { color: colors.learnerText }]}>{t.text}</Text>
            </FadeIn>
          ),
        )}
        {busy ? (
          <FadeIn style={styles.thinking}>
            <ActivityIndicator size="small" color={colors.muted} />
            <Small>The examiner is thinking…</Small>
          </FadeIn>
        ) : null}
      </ScrollView>

      {error ? <ErrorText>{error}</ErrorText> : null}
      {ended ? (
        <Card tone="success">
          <H2>Conversation finished</H2>
          <Button skill="EO" label="See your review" onPress={endNow} />
        </Card>
      ) : (
        <View style={styles.composer}>
          <TextInput
            value={input}
            onChangeText={onType}
            placeholder="Répondez en français…"
            placeholderTextColor={colors.subtle}
            multiline
            style={styles.input}
            accessibilityLabel="Your answer"
            autoCorrect={false}
          />
          <Small>
            {webRecognitionAvailable()
              ? 'Tap Speak (your browser turns speech into text), then check the text and send.'
              : 'Tip: tap the microphone on your keyboard to dictate in French, then send.'}
          </Small>
          <Row>
            {webRecognitionAvailable() ? (
              <Button skill="EO" label={listening ? 'Stop' : 'Speak'} icon={listening ? Stop : Microphone} variant={listening ? 'danger' : 'secondary'} onPress={toggleMic} />
            ) : null}
            <Button skill="EO" label="Send" icon={PaperPlaneRight} onPress={send} disabled={!input.trim() || busy} loading={busy} />
            <View style={{ flex: 1 }} />
            <Button skill="EO" label="End now" variant="ghost" onPress={endNow} />
          </Row>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bubble: { paddingHorizontal: space.lg, paddingVertical: space.md, borderRadius: radius.xl, maxWidth: '86%', gap: space.xs },
  examiner: {
    backgroundColor: colors.examiner,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopLeftRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  learner: { backgroundColor: colors.learner, borderTopRightRadius: radius.sm, alignSelf: 'flex-end' },
  who: { fontSize: font.caption, lineHeight: lineHeight.caption, ...weight.semibold, color: colors.muted },
  bubbleText: { fontSize: font.large, color: colors.text, lineHeight: lineHeight.large },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: skillColors.EO.line, marginTop: 9 },
  composer: {
    gap: space.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.md,
  },
  input: {
    minHeight: 64,
    maxHeight: 160,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.large,
    lineHeight: lineHeight.large - 3,
    color: colors.text,
    outlineColor: skillColors.EO.text,
  },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    marginRight: space.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
  },
  timerText: { fontSize: font.body, ...weight.semibold, color: colors.text, fontVariant: ['tabular-nums'] },
});
