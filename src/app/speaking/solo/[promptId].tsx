import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ArrowRight, Languages, Library, Pause, Play, RotateCcw, Sparkles, Timer } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { countWords, formatSeconds, speakingPrompt, speakingTiming } from '@core/index';

import { Recorder, RecordingPlayer } from '@/components/recorder';
import { PhraseSheet } from '@/components/writing';
import { Body, Button, Card, Chip, ErrorText, H2, Notice, Row, Screen, Segmented, Small, UNREVIEWED_NOTE } from '@/components/ui';
import { uuid } from '@/lib/ids';
import type { SpeakingSession } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, font, lineHeight, radius, space, weight } from '@/lib/theme';
import { useCountdown } from '@/lib/useTimer';

type Step = 'prepare' | 'read' | 'memory' | 'feedback';

/** Keeps the first words of each sentence as memory cues (the scaffold fades). */
function cues(script: string): string {
  return script
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean)
    .map((s) => s.split(/\s+/).slice(0, 3).join(' ') + ' …')
    .join('\n');
}

export default function SoloPractice() {
  const { promptId } = useLocalSearchParams<{ promptId: string }>();
  const prompt = speakingPrompt(promptId);
  const { state, dispatch } = useStore();
  const [step, setStep] = useState<Step>('prepare');
  const [showEnglish, setShowEnglish] = useState(false);
  const [showIdeas, setShowIdeas] = useState(false);
  const [phrasesOpen, setPhrasesOpen] = useState(false);
  const [recordings, setRecordings] = useState<{ uri: string; step: string; at: string }[]>([]);
  const timing = prompt ? speakingTiming(prompt.task) : { prepSeconds: 0, talkSeconds: 0 };
  const timer = useCountdown(timing.talkSeconds);
  const key = `eo:${promptId}`;
  const script = state.drafts[key]?.text ?? '';
  const [said, setSaid] = useState<string | null>(null);

  if (!prompt) {
    return (
      <Screen>
        <ErrorText>Prompt not found.</ErrorText>
      </Screen>
    );
  }

  const setScript = (text: string) => dispatch({ type: 'saveDraft', key, text, at: new Date().toISOString() });
  const addRecording = (uri: string) => setRecordings((r) => [...r, { uri, step, at: new Date().toISOString() }]);

  function toReview() {
    if (!prompt) return;
    const text = (said ?? script).trim();
    const session: SpeakingSession = {
      id: uuid(),
      mode: 'solo',
      task: prompt.task,
      promptId: prompt.id,
      profileId: null,
      turns: [
        { speaker: 'examiner', text: prompt.prompt_fr, at: new Date().toISOString() },
        { speaker: 'learner', text, at: new Date().toISOString() },
      ],
      firedTwistIds: [],
      challengesUsed: 0,
      startedAt: new Date().toISOString(),
      endedAt: new Date().toISOString(),
      offline: false,
      recordings,
      feedback: null,
      model: null,
    };
    dispatch({ type: 'upsertSession', session });
    router.push({ pathname: '/speaking/review/[id]', params: { id: session.id } });
  }

  const help = prompt.task === 2 ? prompt.suggestedQuestions : prompt.followUps;

  return (
    <Screen>
      <Stack.Screen options={{ title: `Task ${prompt.task} · practice` }} />
      <Segmented
        options={[
          { value: 'prepare', label: '1 Prepare' },
          { value: 'read', label: '2 Read aloud' },
          { value: 'memory', label: '3 From memory' },
          { value: 'feedback', label: '4 Feedback' },
        ]}
        value={step}
        onChange={(v) => setStep(v as Step)}
      />

      <Card tone="primary">
        <Row style={{ justifyContent: 'space-between' }}>
          <Small>
            {timing.prepSeconds ? `${timing.prepSeconds / 60} min prep + ` : ''}about {formatSeconds(timing.talkSeconds)} talking
          </Small>
          <Chip label={showEnglish ? 'Hide English' : 'Show English'} icon={Languages} selected={showEnglish} onPress={() => setShowEnglish((v) => !v)} />
        </Row>
        <Body style={{ fontWeight: '600' }}>{prompt.prompt_fr}</Body>
        {showEnglish ? <Small>{prompt.prompt_en}</Small> : null}
      </Card>

      {step === 'prepare' ? (
        <Card>
          <H2>Write your plan or script</H2>
          <Small>Short sentences you can say naturally. You will read it aloud, then say it without it.</Small>
          <TextInput
            value={script}
            onChangeText={setScript}
            multiline
            placeholder="Écrivez vos idées ou votre texte…"
            placeholderTextColor={colors.subtle}
            style={styles.input}
            textAlignVertical="top"
            accessibilityLabel="Your script"
          />
          <Small>{countWords(script)} words</Small>
          <Row>
            <Button label="Phrases" icon={Library} variant="secondary" onPress={() => setPhrasesOpen(true)} />
            {help.length ? <Button label={showIdeas ? 'Hide ideas' : 'Show ideas'} variant="ghost" onPress={() => setShowIdeas((v) => !v)} /> : null}
          </Row>
          {showIdeas ? (
            <View style={styles.ideas}>
              {help.map((h) => (
                <Body key={h}>{h}</Body>
              ))}
            </View>
          ) : null}
          <Button label="Next: read it aloud" icon={ArrowRight} onPress={() => setStep('read')} disabled={countWords(script) < 5} />
        </Card>
      ) : null}

      {step === 'read' || step === 'memory' ? (
        <Card>
          <H2>{step === 'read' ? 'Read your script aloud' : 'Now say it from memory'}</H2>
          <View style={styles.scriptBox}>
            <Body style={styles.script}>{step === 'read' ? script || '(no script yet)' : cues(script)}</Body>
          </View>
          <Row>
            <View style={styles.timer}>
              <Timer size={16} color={colors.muted} strokeWidth={2.25} />
              <Text style={styles.timerText}>{formatSeconds(timer.remaining)}</Text>
            </View>
            <Button
              label={timer.running ? 'Pause' : 'Start timer'}
              icon={timer.running ? Pause : Play}
              variant="ghost"
              onPress={timer.running ? timer.pause : timer.start}
            />
            <Button label="Reset" icon={RotateCcw} variant="ghost" onPress={() => timer.reset()} />
          </Row>
          <Recorder onRecorded={addRecording} />
          {recordings
            .filter((r) => r.step === step)
            .map((r, i) => (
              <RecordingPlayer key={r.uri} uri={r.uri} label={`Recording ${i + 1}`} />
            ))}
          <Button label={step === 'read' ? 'Next: from memory' : 'Next: feedback'} icon={ArrowRight} onPress={() => setStep(step === 'read' ? 'memory' : 'feedback')} />
        </Card>
      ) : null}

      {step === 'feedback' ? (
        <Card>
          <H2>What did you say?</H2>
          <Small>
            Type or dictate (keyboard microphone) what you actually said in your last recording, mistakes included. The AI grades this
            text; it cannot hear your pronunciation.
          </Small>
          {recordings.length ? <RecordingPlayer uri={recordings[recordings.length - 1]!.uri} label="Last recording" /> : null}
          <TextInput
            value={said ?? script}
            onChangeText={setSaid}
            multiline
            placeholderTextColor={colors.subtle}
            style={styles.input}
            textAlignVertical="top"
            accessibilityLabel="What you said"
          />
          <Button label="Continue to AI feedback" icon={Sparkles} onPress={toReview} disabled={countWords(said ?? script) < 10} />
        </Card>
      ) : null}

      <Notice>{UNREVIEWED_NOTE}</Notice>
      <PhraseSheet
        visible={phrasesOpen}
        onClose={() => setPhrasesOpen(false)}
        skill="EO"
        favourites={state.favouritePhrases}
        onToggleFavourite={(id) => dispatch({ type: 'toggleFavouritePhrase', id })}
      />
      <View />
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 160,
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.large,
    lineHeight: lineHeight.large - 1,
    color: colors.text,
    outlineColor: colors.primary,
  },
  ideas: { gap: space.xs, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: space.md },
  scriptBox: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: space.lg },
  script: { fontSize: font.large, lineHeight: lineHeight.large + 3 },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
  },
  timerText: { fontSize: font.body, fontWeight: weight.semibold, color: colors.text, fontVariant: ['tabular-nums'] },
});
