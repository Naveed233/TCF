import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COURSES, listeningFor, shuffledOptions, type V2ListeningItem } from '@core/index';

import { Coco } from '@/components/coco';
import { ComingSoon } from '@/components/coming-soon';
import { PersonSimpleWalk, Play } from '@/components/icons';
import { Badge, Body, Button, Card, Chip, H2, Row, Screen, Small, Title } from '@/components/ui';
import { useListeningAudio } from '@/lib/audio';
import { speakText, stopSpeaking } from '@/lib/speech';
import { activeProfile, resultsFor } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, courseColors, font, fonts, lineHeight, radius, space } from '@/lib/theme';

const LETTERS = ['A', 'B', 'C', 'D'];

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
  return <ListeningSet key={`${profile.id}:${profile.levelId}`} items={items} courseId={profile.courseId} profileId={profile.id} />;
}

function ListeningSet({ items, courseId, profileId }: { items: V2ListeningItem[]; courseId: 'ja' | 'es'; profileId: string }) {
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
        <Question
          key={item.id}
          item={item}
          locale={course.locale}
          tint={courseColors[courseId]}
          onAnswered={(correct) => dispatch({ type: 'recordResult', result: { profileId, itemId: item.id, correct, at: new Date().toISOString() } })}
        />
      ) : (
        <Body muted>No recordings at this level yet.</Body>
      )}
      {item && index < items.length - 1 ? <Button label="Next recording" variant="secondary" onPress={() => setIndex(index + 1)} /> : null}
    </Screen>
  );
}

function Question({
  item,
  locale,
  tint,
  onAnswered,
}: {
  item: V2ListeningItem;
  locale: string;
  tint: { text: string; soft: string };
  onAnswered: (correct: boolean) => void;
}) {
  const audio = useListeningAudio(item.id);
  const { options, answerIndex } = shuffledOptions(item);
  const [plays, setPlays] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [showText, setShowText] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  const answered = chosen !== null;
  const script = item.lines.map((l) => l.text).join(' ');

  function listen(rate: number) {
    setPlays((p) => p + 1);
    if (audio.state === 'ready') audio.play(rate);
    else speakText(script, locale, undefined, rate < 1 ? 0.7 : 0.95);
  }

  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <H2>{item.title}</H2>
        <Badge label={item.lines.length > 1 ? 'Dialogue' : 'Announcement'} />
      </Row>
      <Row>
        <Button label={plays === 0 ? 'Listen' : 'Listen again'} icon={Play} loading={audio.state === 'loading'} onPress={() => listen(1)} />
        <Button label="Slower" icon={PersonSimpleWalk} variant="ghost" disabled={audio.state === 'loading'} onPress={() => listen(0.75)} />
      </Row>
      {audio.state === 'ready' ? <Small>Natural voices, AI-generated.</Small> : null}
      {audio.state === 'failed' ? <Small>Natural voices not available right now. Using the voice built into your device.</Small> : null}

      <Body>{item.question}</Body>
      <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
        {options.map((opt, i) => {
          const isRight = i === answerIndex;
          const isChosen = i === chosen;
          return (
            <Pressable
              key={opt}
              onPress={() => {
                if (answered) return;
                setChosen(i);
                onAnswered(i === answerIndex);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: isChosen, disabled: answered }}
              style={[
                styles.option,
                answered && isRight && { backgroundColor: colors.successSoft, borderColor: colors.success },
                answered && isChosen && !isRight && { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <View style={[styles.letter, { backgroundColor: tint.soft }]}>
                <Text style={[styles.letterText, { color: tint.text }]}>{LETTERS[i]}</Text>
              </View>
              <Text style={styles.optionText}>{opt}</Text>
            </Pressable>
          );
        })}
      </View>

      {answered ? (
        <Row style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <Coco mood={chosen === answerIndex ? 'happy' : 'thinking'} size={56} />
          <View style={{ flex: 1, gap: space.xs }}>
            <Body style={{ fontFamily: fonts.semibold, color: chosen === answerIndex ? colors.success : colors.danger }}>
              {chosen === answerIndex ? 'Correct!' : `Not quite. The answer is ${LETTERS[answerIndex]}.`}
            </Body>
            <Small>{item.explanation}</Small>
          </View>
        </Row>
      ) : (
        <Small>Answer first; the transcript unlocks after you answer.</Small>
      )}
      {answered ? <Chip label={showText ? 'Hide transcript' : 'Show transcript'} selected={showText} onPress={() => setShowText((v) => !v)} /> : null}
      {showText ? (
        <View style={styles.transcript}>
          {item.lines.map((l, i) => (
            <Text key={i} style={styles.line}>
              {item.lines.length > 1 ? (l.voice === 'female' ? 'A: ' : 'B: ') : ''}
              {l.text}
            </Text>
          ))}
          <Small>{item.translation}</Small>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  letter: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  letterText: { fontFamily: fonts.bold, fontSize: font.small },
  optionText: { flex: 1, fontSize: font.body, lineHeight: lineHeight.body, color: colors.text, fontFamily: fonts.regular },
  transcript: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: space.md, gap: space.sm },
  line: { fontSize: font.large, lineHeight: lineHeight.large + 6, color: colors.text, fontFamily: fonts.regular },
});
