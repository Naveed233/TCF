import { Redirect, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { minScoreFor, overallNclc, SKILL_INFO, type Skill } from '@core/index';

import { Badge, Body, Button, Card, H2, Notice, Row, Screen, Small, Title } from '@/components/ui';
import { estimates, nextAction } from '@/lib/estimates';
import { useStore } from '@/lib/store';
import { space } from '@/lib/theme';

const SKILL_ROUTE: Record<Skill, '/speaking' | '/writing' | '/practice'> = {
  EO: '/speaking',
  EE: '/writing',
  CE: '/practice',
  CO: '/practice',
};

const SOURCE_LABEL = {
  mock: 'from a mock test',
  practice: 'from your practice',
  'ai-feedback': 'from AI feedback',
  placement: 'from placement',
  none: '',
} as const;

export default function Home() {
  const { state } = useStore();
  if (!state.onboarded) return <Redirect href="/onboarding" />;

  const est = estimates(state);
  const overall = overallNclc({ CO: est.CO.nclc, CE: est.CE.nclc, EE: est.EE.nclc, EO: est.EO.nclc });
  const action = nextAction(state);
  const actionText =
    action.reason === 'no-data'
      ? `Start with ${SKILL_INFO[action.skill].en.toLowerCase()}: we need one result to plan your next step.`
      : action.reason === 'maintain'
        ? `All skills are at your target. Keep ${SKILL_INFO[action.skill].en.toLowerCase()} sharp: it is your lowest.`
        : `${SKILL_INFO[action.skill].en} is your weakest skill, and your lowest skill decides eligibility.`;

  return (
    <Screen>
      <Title>Bonjour 👋</Title>
      <Card tone="primary">
        <H2>Goal: NCLC {state.targetNclc} in all four skills</H2>
        <Body>
          Overall estimate: {overall === null ? 'not enough data yet' : `NCLC ${overall}`}
        </Body>
        <Small>
          For NCLC {state.targetNclc} you need about {minScoreFor('EO', state.targetNclc) ?? '–'}/20 in speaking and writing, and{' '}
          {minScoreFor('CE', state.targetNclc) ?? '–'}+ in reading. Your overall level is your lowest skill.
        </Small>
      </Card>

      <Card>
        <H2>Next best step</H2>
        <Body>{actionText}</Body>
        <Button label={`Practise ${SKILL_INFO[action.skill].en.toLowerCase()}`} onPress={() => router.push(SKILL_ROUTE[action.skill])} />
      </Card>

      <View style={styles.grid}>
        {(['EO', 'EE', 'CE', 'CO'] as const).map((skill) => {
          const e = est[skill];
          const below = e.nclc !== null && e.nclc < state.targetNclc;
          return (
            <Card key={skill} style={styles.skillCard}>
              <Small>{SKILL_INFO[skill].fr}</Small>
              <H2>{SKILL_INFO[skill].en}</H2>
              <Row>
                <Badge
                  label={e.nclc === null ? 'No estimate yet' : `≈ NCLC ${e.nclc}`}
                  tone={e.nclc === null ? 'muted' : below ? 'warning' : 'success'}
                />
              </Row>
              {e.source !== 'none' ? <Small>{SOURCE_LABEL[e.source]}</Small> : null}
              <Button label="Open" variant="secondary" onPress={() => router.push(SKILL_ROUTE[skill])} />
            </Card>
          );
        })}
      </View>

      <Notice>
        Unofficial practice. TCF is a trademark of France Éducation international. Not affiliated with FEI or IRCC. All
        levels shown are estimates.
      </Notice>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  skillCard: { flexGrow: 1, flexBasis: 160 },
});
