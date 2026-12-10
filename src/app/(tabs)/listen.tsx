import { Redirect } from 'expo-router';
import { useState } from 'react';

import { COURSES, courseLevel, listeningFor, type V2ListeningItem } from '@core/index';

import { ComingSoon } from '@/components/coming-soon';
import { ListeningQuestion } from '@/components/listening-question';
import { Body, Button, Chip, Row, Screen, Title } from '@/components/ui';
import { activeProfile, resultsFor } from '@/lib/state';
import { useStore } from '@/lib/store';
import { courseColors } from '@/lib/theme';

export default function Listen() {
  const { state } = useStore();
  const profile = activeProfile(state);
  if (!profile) return <Redirect href="/onboarding" />;
  if (profile.courseId === 'ar-quran') {
    return (
      <ComingSoon
        skill="listening"
        title="Listen"
        plan={{ 'ar-quran': ['Recitation by human reciters, verse by verse, is in the Quran tab: tap a verse to hear it.'] }}
      />
    );
  }
  const items = listeningFor(profile.courseId, profile.levelId);
  const textBeforeAnswer = Boolean(courseLevel(profile.courseId, profile.levelId)?.listenWithText);
  return (
    <ListeningSet
      key={`${profile.id}:${profile.levelId}`}
      items={items}
      courseId={profile.courseId}
      profileId={profile.id}
      textBeforeAnswer={textBeforeAnswer}
    />
  );
}

function ListeningSet({
  items,
  courseId,
  profileId,
  textBeforeAnswer,
}: {
  items: V2ListeningItem[];
  courseId: 'ja' | 'es';
  profileId: string;
  textBeforeAnswer: boolean;
}) {
  const { state, dispatch } = useStore();
  const done = resultsFor(state, profileId);
  const [index, setIndex] = useState(0);
  const item = items[index];
  const course = COURSES[courseId];
  return (
    <Screen>
      <Title>Listen</Title>
      <Row>
        {items.map((it, i) => (
          <Chip key={it.id} label={`${done.has(it.id) ? '✓ ' : ''}${i + 1}. ${it.title}`} selected={i === index} onPress={() => setIndex(i)} />
        ))}
      </Row>
      {item ? (
        <ListeningQuestion
          key={item.id}
          item={item}
          locale={course.locale}
          tint={courseColors[courseId]}
          showWords
          textBeforeAnswer={textBeforeAnswer}
          onAnswered={(correct) => dispatch({ type: 'recordResult', result: { profileId, itemId: item.id, correct, at: new Date().toISOString() } })}
        />
      ) : (
        <Body muted>No recordings at this level yet.</Body>
      )}
      {item && index < items.length - 1 ? <Button label="Next recording" variant="secondary" onPress={() => setIndex(index + 1)} /> : null}
    </Screen>
  );
}
