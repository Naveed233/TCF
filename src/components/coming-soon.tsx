import { Redirect } from 'expo-router';

import { COURSES, type CourseSkill } from '@core/index';

import { Coco } from '@/components/coco';
import { Body, Card, H2, Row, Screen, Small, Title } from '@/components/ui';
import { activeProfile } from '@/lib/state';
import { useStore } from '@/lib/store';

/** Placeholder for a skill screen that is planned but not built yet (V2 phases 1–3). */
export function ComingSoon({ skill, title, plan }: { skill: CourseSkill; title: string; plan: Record<string, string[]> }) {
  const { state } = useStore();
  const profile = activeProfile(state);
  if (!profile) return <Redirect href="/onboarding" />;
  const course = COURSES[profile.courseId];
  if (!course.skills.includes(skill)) return <Redirect href="/" />;
  const items = plan[profile.courseId] ?? [];
  return (
    <Screen>
      <Title>{title}</Title>
      <Card>
        <Row style={{ flexWrap: 'nowrap' }}>
          <Coco mood="determined" size={64} />
          <H2 style={{ flex: 1 }}>Coming in the next update</H2>
        </Row>
        <Body muted>
          {course.name} · {course.levels.find((l) => l.id === profile.levelId)?.label}
        </Body>
        {items.map((line) => (
          <Small key={line}>• {line}</Small>
        ))}
      </Card>
    </Screen>
  );
}
