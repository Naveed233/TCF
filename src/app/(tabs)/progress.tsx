import { router } from 'expo-router';
import { Linking, View } from 'react-native';

import { checkPrograms, SKILL_INFO, speakingPrompt, writingSet } from '@core/index';

import { ArrowCounterClockwise, ArrowSquareOut, CaretRight } from '@/components/icons';
import { SkillBadge } from '@/components/skill';
import { Badge, Body, Button, Card, H2, Notice, ProgressBar, Row, Screen, Small, Title } from '@/components/ui';
import { estimates } from '@/lib/estimates';
import { useStore } from '@/lib/store';
import { skillColors, space } from '@/lib/theme';

export default function Progress() {
  const { state } = useStore();
  const est = estimates(state);
  const levels = { CO: est.CO.nclc, CE: est.CE.nclc, EE: est.EE.nclc, EO: est.EO.nclc };
  const programs = checkPrograms(levels);
  const due = state.reviewCards.filter((c) => new Date(c.card.due) <= new Date()).length;

  return (
    <Screen>
      <Title>Progress</Title>
      <Card>
        <H2>Estimated level by skill</H2>
        {(['EO', 'EE', 'CE', 'CO'] as const).map((s) => (
          <Row key={s} style={{ flexWrap: 'nowrap', gap: space.md }}>
            <SkillBadge skill={s} size={36} />
            <View style={{ flex: 1, gap: space.xs }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Body>{SKILL_INFO[s].en}</Body>
                <Badge
                  label={est[s].nclc === null ? 'No estimate' : `≈ NCLC ${est[s].nclc}`}
                  tone={est[s].nclc === null ? 'muted' : est[s].nclc! >= state.targetNclc ? 'success' : 'warning'}
                />
              </Row>
              <ProgressBar value={(est[s].nclc ?? 0) / state.targetNclc} color={skillColors[s].line} />
            </View>
          </Row>
        ))}
        <Small>Target: NCLC {state.targetNclc}. Estimates come from your practice and AI feedback, not official results.</Small>
      </Card>

      <Card>
        <H2>What these levels would unlock</H2>
        {programs.map((p) => (
          <Row key={p.id} style={{ justifyContent: 'space-between' }}>
            <Body style={{ flex: 1 }}>{p.name}</Body>
            <Badge
              label={p.met ? 'On track' : `Need: ${p.gaps.map((g) => `${g.skill} ${g.need}`).join(', ')}`}
              tone={p.met ? 'success' : 'muted'}
            />
            <Button label="Rules" icon={ArrowSquareOut} variant="ghost" onPress={() => Linking.openURL(p.url)} />
          </Row>
        ))}
        <Small>Program rules change. The official IRCC pages are the only reference.</Small>
      </Card>

      <Card>
        <H2>Review deck</H2>
        <Body>
          {state.reviewCards.length} cards · {due} due now
        </Body>
        <Button label="Review now" icon={ArrowCounterClockwise} variant="secondary" onPress={() => router.push('/review')} disabled={!due} />
      </Card>

      <Card>
        <H2>Recent writing</H2>
        {state.writing.length === 0 ? <Small>No graded writing yet.</Small> : null}
        {state.writing.slice(0, 10).map((w) => (
          <Row key={w.id} style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>
              {writingSet(w.setId)?.theme ?? w.setId} · Task {w.task} · {new Date(w.createdAt).toLocaleDateString()}
            </Small>
            <Button label="Open" icon={CaretRight} variant="ghost" onPress={() => router.push({ pathname: '/writing/feedback/[id]', params: { id: w.id } })} />
          </Row>
        ))}
      </Card>

      <Card>
        <H2>Recent speaking</H2>
        {state.speaking.length === 0 ? <Small>No speaking sessions yet.</Small> : null}
        {state.speaking.slice(0, 10).map((s) => (
          <Row key={s.id} style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>
              Task {s.task} · {speakingPrompt(s.promptId)?.prompt_en.slice(0, 36) ?? s.promptId} · {new Date(s.startedAt).toLocaleDateString()}
            </Small>
            <Button label="Open" icon={CaretRight} variant="ghost" onPress={() => router.push({ pathname: '/speaking/review/[id]', params: { id: s.id } })} />
          </Row>
        ))}
      </Card>

      <Card>
        <H2>Reading & listening</H2>
        <Body>
          {state.attempts.length} answers · {state.attempts.filter((a) => a.correct).length} correct
        </Body>
      </Card>
      <Notice>Your progress is saved on this device{'\n'}and copied to your account when the server is set up.</Notice>
    </Screen>
  );
}
