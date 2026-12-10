import { Eye } from 'lucide-react-native';
import { useMemo, useState } from 'react';

import { dueCards, reviewCard, type GradeName } from '@core/index';

import { Body, Button, Card, H2, Row, Screen, Small } from '@/components/ui';
import { useStore } from '@/lib/store';

const GRADE_LABELS: { grade: GradeName; label: string }[] = [
  { grade: 'again', label: 'Again' },
  { grade: 'hard', label: 'Hard' },
  { grade: 'good', label: 'Good' },
  { grade: 'easy', label: 'Easy' },
];

/** Spaced review (FSRS): recall first, then check and rate how well you remembered. */
export default function Review() {
  const { state, dispatch } = useStore();
  const [startedAt] = useState(() => new Date());
  const queue = useMemo(() => dueCards(state.reviewCards, startedAt), [state.reviewCards, startedAt]);
  const [revealed, setRevealed] = useState(false);
  const card = queue[0];

  if (!card) {
    return (
      <Screen>
        <Card tone="success">
          <H2>All done for now</H2>
          <Body>Cards come back when you are about to forget them. Mistakes from practice and feedback are added automatically.</Body>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <Small>{queue.length} cards due</Small>
      <Card>
        <Small>{card.kind === 'item' ? 'Mistake' : card.kind === 'word' ? 'Word' : 'Phrase'}</Small>
        <H2>{card.front}</H2>
        {revealed ? <Body>{card.back}</Body> : <Small>Try to recall the correct answer before you look.</Small>}
      </Card>
      {revealed ? (
        <Row>
          {GRADE_LABELS.map((g) => (
            <Button
              key={g.grade}
              label={g.label}
              variant={g.grade === 'good' ? 'primary' : 'secondary'}
              onPress={() => {
                dispatch({ type: 'upsertCards', cards: [reviewCard(card, g.grade, new Date())] });
                setRevealed(false);
              }}
            />
          ))}
        </Row>
      ) : (
        <Button label="Show answer" icon={Eye} onPress={() => setRevealed(true)} />
      )}
    </Screen>
  );
}
