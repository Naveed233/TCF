import { router } from 'expo-router';
import { useState } from 'react';

import { CE_ITEMS, CO_ITEMS, itemsFor, PRACTICE_LEVELS } from '@core/index';

import { ArrowCounterClockwise, ArrowRight } from '@/components/icons';
import { SkillTitle } from '@/components/skill';
import { Badge, Body, Button, Card, H2, Notice, Row, Screen, Segmented, Small, UNREVIEWED_NOTE } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function PracticeHome() {
  const { state } = useStore();
  const [section, setSection] = useState<'CE' | 'CO'>('CE');
  const total = section === 'CE' ? CE_ITEMS.length : CO_ITEMS.length;
  const due = state.reviewCards.filter((c) => new Date(c.card.due) <= new Date()).length;

  return (
    <Screen>
      <SkillTitle skill={section}>Reading & Listening</SkillTitle>
      <Segmented
        options={[
          { value: 'CE', label: 'Reading (CE)' },
          { value: 'CO', label: 'Listening (CO)' },
        ]}
        value={section}
        skill={section}
        onChange={(v) => setSection(v as 'CE' | 'CO')}
      />
      <Body muted>
        {section === 'CE'
          ? 'Short documents and texts with multiple-choice questions. Real test: 39 questions in 60 minutes.'
          : 'Listen, then answer. Real test: 39 questions in 35 minutes, each recording played once. Audio uses your device’s French voice.'}
      </Body>
      {PRACTICE_LEVELS.map((level) => {
        const items = itemsFor(section, level.id);
        const ids = new Set(items.map((i) => i.id));
        const tries = state.attempts.filter((a) => ids.has(a.itemId));
        const correct = tries.filter((a) => a.correct).length;
        return (
          <Card key={level.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <H2>{level.label}</H2>
              {tries.length ? (
                <Badge label={`${Math.round((correct / tries.length) * 100)}% correct`} tone={correct / tries.length >= 0.8 ? 'success' : 'warning'} />
              ) : (
                <Badge label="New" />
              )}
            </Row>
            <Small>{items.length} questions</Small>
            <Button
              label="Practise"
              icon={ArrowRight}
              variant="secondary"
              skill={section}
              onPress={() => router.push({ pathname: '/practice/[section]', params: { section, level: level.id } })}
            />
          </Card>
        );
      })}
      <Card>
        <H2>Mistakes to review</H2>
        <Body>{due ? `${due} cards are due today.` : 'Nothing due right now.'}</Body>
        <Button label="Open review" icon={ArrowCounterClockwise} variant="secondary" onPress={() => router.push('/review')} disabled={!due} />
      </Card>
      <Notice>
        {total} questions in this early version. Full 39-question mock tests come later. {UNREVIEWED_NOTE}
      </Notice>
    </Screen>
  );
}
