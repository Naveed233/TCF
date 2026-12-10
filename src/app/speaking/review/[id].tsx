import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { conversationMetrics, newReviewCard, speakingPrompt, type SpeakingFeedback } from '@core/index';

import { ArrowCounterClockwise, Sparkle } from '@/components/icons';
import { FeedbackView } from '@/components/feedback';
import { Badge, Body, Button, Card, ErrorText, H2, Row, Screen, Small } from '@/components/ui';
import { callFunction, syncInsert } from '@/lib/backend';
import { uuid } from '@/lib/ids';
import { useStore } from '@/lib/store';
import { space, fonts } from '@/lib/theme';

export default function SpeakingReview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const session = state.speaking.find((s) => s.id === id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!session) {
    return (
      <Screen>
        <ErrorText>Session not found.</ErrorText>
      </Screen>
    );
  }
  const prompt = speakingPrompt(session.promptId);
  const m = conversationMetrics(session.turns);

  async function getFeedback() {
    if (!session) return;
    setBusy(true);
    setError(null);
    const result = await callFunction<{ feedback: SpeakingFeedback; model: string }>('grade-speaking', {
      task: session.task,
      promptId: session.promptId,
      profileId: session.profileId,
      turns: session.turns.map(({ speaker, text }) => ({ speaker, text })),
      targetNclc: state.targetNclc,
      metrics: {
        learnerTurns: m.learnerTurns,
        avgWordsPerTurn: m.avgWordsPerTurn,
        shortAnswers: m.shortAnswers,
        avgResponseDelayMs: m.avgResponseDelayMs,
        questionsAsked: m.questionsAsked,
        repeatedPhrases: m.repeatedPhrases,
      },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    const updated = { ...session, feedback: result.data.feedback, model: result.data.model, endedAt: session.endedAt ?? new Date().toISOString() };
    dispatch({ type: 'upsertSession', session: updated });
    void syncInsert('submissions', {
      id: session.id,
      skill: 'EO',
      task: session.task,
      prompt_id: session.promptId,
      body: session.turns.map((t) => `${t.speaker === 'examiner' ? 'E' : 'C'}: ${t.text}`).join('\n').slice(0, 20000),
      word_count: m.totalLearnerWords,
      status: 'graded',
      feedback: result.data.feedback,
      model: result.data.model,
      graded_at: new Date().toISOString(),
    });
  }

  function redo() {
    if (!session) return;
    if (session.mode === 'solo') {
      router.replace({ pathname: '/speaking/solo/[promptId]', params: { promptId: session.promptId } });
      return;
    }
    const next = {
      ...session,
      id: uuid(),
      turns: [],
      firedTwistIds: [],
      challengesUsed: 0,
      startedAt: new Date().toISOString(),
      endedAt: null,
      feedback: null,
      model: null,
      recordings: [],
    };
    dispatch({ type: 'upsertSession', session: next });
    router.replace({ pathname: '/speaking/session/[id]', params: { id: next.id } });
  }

  return (
    <Screen>
      <Small>
        Task {session.task} · {prompt?.prompt_en ?? session.promptId}
      </Small>
      <Card>
        <H2>What we measured</H2>
        <Row>
          <Badge label={`${m.learnerTurns} ${m.learnerTurns === 1 ? 'answer' : 'answers'}`} tone="primary" />
          <Badge label={`${m.avgWordsPerTurn} words per answer`} tone="primary" />
          <Badge label={`${m.shortAnswers} short ${m.shortAnswers === 1 ? 'answer' : 'answers'}`} tone={m.shortAnswers > 1 ? 'warning' : 'primary'} />
          {m.avgResponseDelayMs !== null ? <Badge label={`${(m.avgResponseDelayMs / 1000).toFixed(1)} s to start answering`} tone="primary" /> : null}
          {session.task === 2 ? <Badge label={`${m.questionsAsked} questions asked`} tone="primary" /> : null}
        </Row>
        {m.repeatedPhrases.length ? <Small>Repeated: {m.repeatedPhrases.map((p) => `« ${p} »`).join(', ')}</Small> : null}
        <Small>Measured from the transcript. Pronunciation is not assessed.</Small>
      </Card>

      {session.feedback ? (
        <FeedbackView
          skill="EO"
          feedback={session.feedback}
          onTryAgain={redo}
          onAddToReview={() => {
            const now = new Date();
            dispatch({
              type: 'upsertCards',
              cards: session.feedback!.errors.map((e, i) => newReviewCard('item', `${session.id}-${i}`, e.quote, `${e.correction}\n${e.explanation}`, now)),
            });
          }}
        />
      ) : (
        <Card tone="primary">
          <H2>AI feedback</H2>
          <Body>Get rubric scores, corrections, a conversation review and an improved version one level up.</Body>
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Button skill="EO" label="Get AI feedback" icon={Sparkle} onPress={getFeedback} loading={busy} disabled={m.totalLearnerWords < 10} />
          {m.totalLearnerWords < 10 ? <Small>Say a bit more first (at least 10 words).</Small> : null}
        </Card>
      )}

      <Card>
        <H2>Transcript</H2>
        <View style={{ gap: space.xs }}>
          {session.turns.map((t, i) => (
            <Body key={i}>
              <Body style={{ fontFamily: fonts.semibold }}>{t.speaker === 'examiner' ? 'Examinateur : ' : 'Vous : '}</Body>
              {t.text}
            </Body>
          ))}
        </View>
      </Card>
      <Button skill="EO" label={session.mode === 'solo' ? 'Practise again' : 'Redo with the same examiner'} icon={ArrowCounterClockwise} onPress={redo} />
    </Screen>
  );
}
