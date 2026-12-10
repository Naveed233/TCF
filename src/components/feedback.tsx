import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { bandInfo, RUBRIC, summarizeFeedback, type Feedback, type SpeakingFeedback } from '@core/index';

import { Coco, type CocoMood } from '@/components/coco';
import { ArrowCounterClockwise, Eye, EyeSlash, ListPlus } from '@/components/icons';
import { Badge, Body, Button, Card, ESTIMATE_NOTE, H2, Notice, Row, Small } from '@/components/ui';
import { colors, font, lineHeight, space, fonts } from '@/lib/theme';

const MOMENT_LABEL: Record<SpeakingFeedback['moments'][number]['kind'], string> = {
  froze: 'Froze',
  repeated: 'Repeated an idea',
  short: 'Short answer',
  'off-topic': 'Off topic',
  misunderstood: 'Misunderstood',
  filler: 'Filler words',
  'good-recovery': 'Good recovery',
};

/** Coco's reaction per rubric band (1–5). */
const CHEER: Record<number, [CocoMood, string]> = {
  1: ['encouraging', 'Tu peux le faire !'],
  2: ['encouraging', 'Tu peux le faire !'],
  3: ['determined', 'On continue !'],
  4: ['happy', 'Bien joué !'],
  5: ['celebrating', 'Génial !'],
};

/**
 * Feedback in the order that helps learning: estimate → try to self-correct first →
 * then the corrections → what to work on next → model answer.
 */
export function FeedbackView({
  skill,
  feedback,
  onTryAgain,
  onAddToReview,
}: {
  skill: 'EE' | 'EO';
  feedback: Feedback | SpeakingFeedback;
  onTryAgain?: () => void;
  onAddToReview?: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const [showModel, setShowModel] = useState(false);
  const summary = summarizeFeedback(skill, feedback);
  const priority = feedback.criteria.find((c) => c.id === summary.priority);
  const nextDescriptor =
    priority && priority.band < 5 ? RUBRIC.skills[skill].find((c) => c.id === summary.priority)?.descriptors[priority.band] : null;
  const moments = 'moments' in feedback ? feedback.moments : [];

  return (
    <View style={{ gap: space.md }}>
      <Card skill={skill}>
        <Row style={{ flexWrap: 'nowrap', gap: space.md }}>
          <Coco mood={CHEER[Math.min(5, Math.max(1, summary.band))]![0]} size={72} />
          <View style={{ flex: 1, gap: space.xxs }}>
            <Text style={styles.cheer}>{CHEER[Math.min(5, Math.max(1, summary.band))]![1]}</Text>
            <Small>Estimated level</Small>
            <H2>
              {summary.label} · band {summary.band}/5
            </H2>
          </View>
        </Row>
        <Body>{feedback.summary}</Body>
        <Notice>{ESTIMATE_NOTE} Rubric adapted from Objectif NCLC (READ FRANCE SAS), CC BY 4.0, modified.</Notice>
      </Card>

      <Card tone="warning">
        <H2>Try to fix it yourself first</H2>
        <Body>{feedback.selfCorrectHint}</Body>
        <Row>
          {onTryAgain ? <Button label="Try again" icon={ArrowCounterClockwise} onPress={onTryAgain} /> : null}
          {!revealed ? <Button label="Show corrections" icon={Eye} variant="secondary" onPress={() => setRevealed(true)} /> : null}
        </Row>
      </Card>

      {revealed ? (
        <Card>
          <H2>Corrections</H2>
          {feedback.errors.length === 0 ? <Body muted>No errors flagged.</Body> : null}
          {feedback.errors.map((e, i) => (
            <View key={i} style={styles.error}>
              <Text style={styles.wrong}>{e.quote}</Text>
              <Text style={styles.right}>→ {e.correction}</Text>
              <Small>
                {e.category} · {e.explanation}
              </Small>
            </View>
          ))}
          {onAddToReview && feedback.errors.length > 0 ? (
            <Button label="Add these to my review deck" icon={ListPlus} variant="secondary" onPress={onAddToReview} />
          ) : null}
        </Card>
      ) : null}

      <Card>
        <H2>Work on next: {summary.priorityName}</H2>
        {priority ? <Body>{priority.comment}</Body> : null}
        {nextDescriptor ? (
          <Small>
            To reach {bandInfo(Math.min(5, (priority?.band ?? 1) + 1)).label}: {nextDescriptor}
          </Small>
        ) : null}
      </Card>

      <Card>
        <H2>By criterion</H2>
        {feedback.criteria.map((c) => {
          const name = RUBRIC.skills[skill].find((r) => r.id === c.id)?.name ?? c.id;
          return (
            <View key={c.id} style={styles.criterion}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Body style={{ fontFamily: fonts.semibold }}>{name}</Body>
                <Badge label={bandInfo(c.band).label} tone={c.id === summary.priority ? 'warning' : 'primary'} />
              </Row>
              <Small>{c.comment}</Small>
            </View>
          );
        })}
      </Card>

      {feedback.strengths.length ? (
        <Card tone="success">
          <H2>What works</H2>
          {feedback.strengths.map((s, i) => (
            <Body key={i}>• {s}</Body>
          ))}
        </Card>
      ) : null}

      {moments.length ? (
        <Card>
          <H2>Conversation review</H2>
          {moments.map((m, i) => (
            <View key={i} style={styles.criterion}>
              <Badge label={MOMENT_LABEL[m.kind]} tone={m.kind === 'good-recovery' ? 'success' : 'warning'} />
              <Body style={{ fontStyle: 'italic' }}>« {m.quote} »</Body>
              <Small>{m.tip}</Small>
            </View>
          ))}
        </Card>
      ) : null}

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2>Improved version (one level up)</H2>
          <Button label={showModel ? 'Hide' : 'Show'} icon={showModel ? EyeSlash : Eye} variant="ghost" onPress={() => setShowModel((v) => !v)} />
        </Row>
        {showModel ? <Body>{feedback.improvedAnswer}</Body> : <Small>Try your own redo before reading it.</Small>}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  cheer: { color: colors.heading, fontSize: font.large, lineHeight: lineHeight.large, fontFamily: fonts.bold },
  error: { gap: 2, paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  wrong: { color: colors.danger, textDecorationLine: 'line-through', fontSize: font.body, lineHeight: lineHeight.body },
  right: { color: colors.success, fontSize: font.body, lineHeight: lineHeight.body, fontFamily: fonts.semibold },
  criterion: { gap: 4, paddingVertical: space.xs },
});
