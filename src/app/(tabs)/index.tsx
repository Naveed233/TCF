import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { minScoreFor, overallNclc, SKILL_INFO, type Skill } from '@core/index';

import { ArrowRight } from '@/components/icons';
import { CocoSays } from '@/components/coco';
import { RouteMap } from '@/components/route-map';
import { SKILL_ICON } from '@/components/skill';
import { Badge, Body, Button, Card, FadeIn, H2, Notice, Row, Screen, Small } from '@/components/ui';
import { estimates, nextAction } from '@/lib/estimates';
import { useStore } from '@/lib/store';
import { colors, font, ink, lineHeight, radius, shadow, skillColors, space, weight } from '@/lib/theme';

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
      <CocoSays mood="happy" fr="Bonjour ! Prêt(e) pour ton TCF Canada ?" en="Let's get you ready for your TCF Canada." />
      <FadeIn style={styles.route}>
        <H2 style={styles.routeTitle}>Goal: NCLC {state.targetNclc} in all four skills</H2>
        <Row style={{ alignItems: 'baseline' }}>
          {overall !== null ? <Text style={styles.overall}>{overall}</Text> : null}
          <Body style={styles.routeMuted}>
            {overall === null ? 'Overall estimate: not enough data yet' : `Overall estimate: NCLC ${overall}`}
          </Body>
        </Row>
        <RouteMap target={state.targetNclc} levels={{ EO: est.EO.nclc, EE: est.EE.nclc, CE: est.CE.nclc, CO: est.CO.nclc }} />
        <Small style={styles.routeMuted}>
          For NCLC {state.targetNclc} you need about {minScoreFor('EO', state.targetNclc) ?? '–'}/20 in speaking and writing, and{' '}
          {minScoreFor('CE', state.targetNclc) ?? '–'}+ in reading. Your overall level is your lowest skill.
        </Small>
      </FadeIn>

      <Card skill={action.skill}>
        <H2>Next best step</H2>
        <Body>{actionText}</Body>
        <Button
          label={`Practise ${SKILL_INFO[action.skill].en.toLowerCase()}`}
          icon={ArrowRight}
          skill={action.skill}
          onPress={() => router.push(SKILL_ROUTE[action.skill])}
        />
      </Card>

      <View style={styles.grid}>
        {(['EO', 'EE', 'CE', 'CO'] as const).map((skill) => {
          const e = est[skill];
          const below = e.nclc !== null && e.nclc < state.targetNclc;
          const Icon = SKILL_ICON[skill];
          return (
            <Pressable
              key={skill}
              accessibilityRole="button"
              accessibilityLabel={`Open ${SKILL_INFO[skill].en}`}
              onPress={() => router.push(SKILL_ROUTE[skill])}
              style={({ pressed }) => [styles.skillCard, pressed && styles.skillPressed]}
            >
              <View style={[styles.skillIcon, { backgroundColor: skillColors[skill].soft }]}>
                <Icon size={28} color={skillColors[skill].text} duotone />
              </View>
              <View style={{ gap: space.xxs }}>
                <H2>{SKILL_INFO[skill].en}</H2>
                <Small>{SKILL_INFO[skill].fr}</Small>
              </View>
              <Badge
                label={e.nclc === null ? 'No estimate yet' : `≈ NCLC ${e.nclc}`}
                tone={e.nclc === null ? 'muted' : below ? 'warning' : 'success'}
              />
              {e.source !== 'none' ? <Small>{SOURCE_LABEL[e.source]}</Small> : null}
            </Pressable>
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
  route: { backgroundColor: ink.bg, borderRadius: radius.lg, padding: space.lg + 4, gap: space.md, boxShadow: shadow.raised },
  routeTitle: { color: ink.text, fontSize: font.large },
  routeMuted: { color: ink.muted },
  overall: { fontSize: font.hero + 8, lineHeight: lineHeight.hero + 6, ...weight.bold, color: ink.text, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  skillCard: {
    flexGrow: 1,
    flexBasis: 160,
    gap: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    boxShadow: shadow.card,
    padding: space.lg,
  },
  skillPressed: { backgroundColor: colors.surfaceAlt },
  skillIcon: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
