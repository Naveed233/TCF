import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';

import { checkPrograms } from '@core/index';

import { Body, Button, Card, Chip, H2, Notice, Row, Screen, Small, Title } from '@/components/ui';
import { useStore } from '@/lib/store';

const TARGETS = [4, 5, 6, 7, 8, 9, 10];

export default function Onboarding() {
  const { state, dispatch } = useStore();
  const [target, setTarget] = useState(state.targetNclc);
  const unlocked = checkPrograms({ CO: target, CE: target, EE: target, EO: target }).filter((p) => p.met);

  return (
    <Screen>
      <Title>Prepare for TCF Canada</Title>
      <Body muted>
        This app trains your French speaking and writing first, with an AI examiner and AI feedback, plus reading and
        listening practice.
      </Body>
      <Card>
        <H2>What level do you need?</H2>
        <Small>Most Express Entry candidates aim for NCLC 7 in all four skills.</Small>
        <Row>
          {TARGETS.map((t) => (
            <Chip key={t} label={`NCLC ${t}`} selected={t === target} onPress={() => setTarget(t)} />
          ))}
        </Row>
        <Small>
          At NCLC {target} in all four skills: {unlocked.length ? unlocked.map((p) => p.name).join(' · ') : 'below the main program thresholds'}.
          Rules change: always check the official IRCC pages.
        </Small>
      </Card>
      <Button
        label="Start"
        icon={ArrowRight}
        onPress={() => {
          dispatch({ type: 'finishOnboarding', target });
          router.replace('/');
        }}
      />
      <Notice>Unofficial practice. Not affiliated with France Éducation international or IRCC.</Notice>
    </Screen>
  );
}
