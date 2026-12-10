import { Redirect, router } from 'expo-router';
import { ArrowRight, BookOpen, Headphones, MessagesSquare, PenLine, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { minScoreFor, overallNclc, SKILL_INFO, type Skill } from '@core/index';

import { Badge, Body, Button, Card, H2, Notice, Row, Screen, Small, Title } from '@/components/ui';
import { estimates, nextAction } from '@/lib/estimates';
import { useStore } from '@/lib/store';
import { colors, font, lineHeight, radius, space, weight } from '@/lib/theme';

const SKILL_ROUTE: Record<Skill, '/speaking' | '/writing' | '/practice'> = {
  EO: '/speaking',
  EE: '/writing',
  CE: '/practice',
  CO: '/practice',
};

const SKILL_ICON: Record<Skill, LucideIcon> = { EO: MessagesSquare, EE: PenLine, CE: BookOpen, CO: Headphones };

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
      <Title>Bonjour</Title>
      <Card tone="primary" style={styles.goal}>
        <H2 style={styles.goalTitle}>Goal: NCLC {state.targetNclc} in all four skills</H2>
        <Row style={{ alignItems: 'baseline' }}>
          {overall !== null ? <Text style={styles.overall}>{overall}</Text> : null}
          <Body muted>{overall === null ? 'Overall estimate: not enough data yet' : `Overall estimate: NCLC ${overall}`}</Body>
        </Row>
        <Small>
          For NCLC {state.targetNclc} you need about {minScoreFor('EO', state.targetNclc) ?? '–'}/20 in speaking and writing, and{' '}
          {minScoreFor('CE', state.targetNclc) ?? '–'}+ in reading. Your overall level is your lowest skill.
        </Small>
      </Card>

      <Card>
        <H2>Next best step</H2>
        <Body>{actionText}</Body>
        <Button
          label={`Practise ${SKILL_INFO[action.skill].en.toLowerCase()}`}
          icon={ArrowRight}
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
              <View style={styles.skillIcon}>
                <Icon size={20} color={colors.primary} strokeWidth={2} />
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
  goal: { gap: space.sm },
  goalTitle: { fontSize: font.large },
  overall: { fontSize: font.hero + 6, lineHeight: lineHeight.hero + 4, fontWeight: weight.bold, color: colors.primary, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  skillCard: {
    flexGrow: 1,
    flexBasis: 160,
    gap: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  skillPressed: { backgroundColor: colors.surfaceAlt },
  skillIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
