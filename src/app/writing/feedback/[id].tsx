import { router, useLocalSearchParams } from 'expo-router';

import { newReviewCard, writingSet } from '@core/index';

import { ArrowCounterClockwise, ArrowRight } from '@/components/icons';
import { FeedbackView } from '@/components/feedback';
import { Body, Button, Card, ErrorText, H2, Row, Screen, Small } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function WritingFeedback() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const submission = state.writing.find((w) => w.id === id);
  if (!submission?.feedback) {
    return (
      <Screen>
        <ErrorText>Feedback not found.</ErrorText>
      </Screen>
    );
  }
  const set = writingSet(submission.setId);
  const feedback = submission.feedback;

  const openEditor = (task: number) => router.push({ pathname: '/writing/[setId]', params: { setId: submission.setId, task: String(task) } });

  return (
    <Screen>
      <Small>
        {set?.theme ?? submission.setId} · Task {submission.task} · {submission.wordCount} words ·{' '}
        {new Date(submission.createdAt).toLocaleString()}
      </Small>
      <FeedbackView
        skill="EE"
        feedback={feedback}
        onTryAgain={() => openEditor(submission.task)}
        onAddToReview={() => {
          const now = new Date();
          dispatch({
            type: 'upsertCards',
            cards: feedback.errors.map((e, i) =>
              newReviewCard('item', `${submission.id}-${i}`, e.quote, `${e.correction}\n${e.explanation}`, now),
            ),
          });
        }}
      />
      <Card>
        <H2>Your text</H2>
        <Body>{submission.text}</Body>
      </Card>
      <Row>
        <Button skill="EE" label="Redo this task" icon={ArrowCounterClockwise} onPress={() => openEditor(submission.task)} />
        {submission.task < 3 ? <Button skill="EE" label="Next task" icon={ArrowRight} variant="secondary" onPress={() => openEditor(submission.task + 1)} /> : null}
      </Row>
    </Screen>
  );
}
