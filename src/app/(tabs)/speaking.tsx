import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { EXAMINER_PROFILES, SPEAKING_PROMPTS, speakingTiming, TASK_SPECS, type ExamTask } from '@core/index';

import { Badge, Body, Button, Card, Chip, H2, Notice, Row, Screen, Segmented, Small, Title, UNREVIEWED_NOTE } from '@/components/ui';
import { backendConfigured } from '@/lib/backend';
import { uuid } from '@/lib/ids';
import type { SpeakingSession } from '@/lib/state';
import { useStore } from '@/lib/store';
import { space } from '@/lib/theme';

export default function SpeakingHome() {
  const { state, dispatch } = useStore();
  const [task, setTask] = useState<ExamTask>(1);
  const [profileId, setProfileId] = useState('professional');
  const prompts = SPEAKING_PROMPTS.filter((p) => p.task === task);
  const [promptId, setPromptId] = useState<string>(prompts[0]!.id);
  const selectedPrompt = prompts.find((p) => p.id === promptId) ?? prompts[0]!;
  const spec = TASK_SPECS.speaking.tasks.find((t) => t.task === task)!;
  const offlineBlocked = !backendConfigured && task === 2;

  function surprise() {
    const recent = new Set(state.speaking.slice(0, 5).map((s) => s.promptId));
    const pool = prompts.filter((p) => !recent.has(p.id));
    const pick = (pool.length ? pool : prompts)[Math.floor(Math.random() * (pool.length || prompts.length))]!;
    setPromptId(pick.id);
  }

  function start() {
    const session: SpeakingSession = {
      id: uuid(),
      mode: 'examiner',
      task,
      promptId: selectedPrompt.id,
      profileId,
      turns: [],
      firedTwistIds: [],
      challengesUsed: 0,
      startedAt: new Date().toISOString(),
      endedAt: null,
      offline: !backendConfigured,
      recordings: [],
      feedback: null,
      model: null,
    };
    dispatch({ type: 'upsertSession', session });
    router.push({ pathname: '/speaking/session/[id]', params: { id: session.id } });
  }

  const timing = speakingTiming(task);
  return (
    <Screen>
      <Title>Speaking (Expression orale)</Title>
      <Card tone="primary">
        <H2>AI examiner</H2>
        <Body>Practise real conversations. The examiner follows up, interrupts long memorised answers and adds surprises, like a real exam.</Body>
        <Segmented
          options={[
            { value: 1, label: 'Task 1' },
            { value: 2, label: 'Task 2' },
            { value: 3, label: 'Task 3' },
          ]}
          value={task}
          onChange={(v) => {
            setTask(v as ExamTask);
            setPromptId(SPEAKING_PROMPTS.find((p) => p.task === v)!.id);
          }}
        />
        <Small>
          {spec.label} · {timing.prepSeconds ? `${timing.prepSeconds / 60} min preparation + ` : ''}
          {Math.floor(timing.talkSeconds / 60)} min {timing.talkSeconds % 60 ? `${timing.talkSeconds % 60} s` : ''}
        </Small>

        <H2>Examiner</H2>
        <View style={{ gap: space.sm }}>
          {EXAMINER_PROFILES.map((p) => (
            <Pressable key={p.id} onPress={() => setProfileId(p.id)} accessibilityRole="radio" accessibilityState={{ checked: p.id === profileId }}>
              <Card style={p.id === profileId ? { borderColor: '#2B59C3', borderWidth: 2 } : undefined}>
                <Body style={{ fontWeight: '600' }}>{p.name}</Body>
                <Small>{p.description}</Small>
              </Card>
            </Pressable>
          ))}
        </View>

        <Row style={{ justifyContent: 'space-between' }}>
          <H2>Topic</H2>
          <Button label="🎲 Surprise me" variant="ghost" onPress={surprise} />
        </Row>
        <Row>
          {prompts.map((p) => (
            <Chip key={p.id} label={p.prompt_en.split(/[.:?]/)[0]!.slice(0, 48)} selected={p.id === selectedPrompt.id} onPress={() => setPromptId(p.id)} />
          ))}
        </Row>
        <Body>{selectedPrompt.prompt_fr}</Body>
        {offlineBlocked ? (
          <Small>Task 2 role-plays need the AI server, which is not set up in this build. Try task 1 or 3 (offline examiner).</Small>
        ) : null}
        {!backendConfigured && !offlineBlocked ? <Badge label="Offline examiner: fixed questions, no AI" tone="warning" /> : null}
        <Button label="Start the conversation" onPress={start} disabled={offlineBlocked} />
      </Card>

      <Card>
        <H2>Practise on your own</H2>
        <Body muted>Prepare → read aloud → say it from memory → record → feedback. Best before facing the examiner.</Body>
        {([1, 2, 3] as const).map((t) => (
          <View key={t} style={{ gap: space.xs }}>
            <Small style={{ fontWeight: '700' }}>Task {t}</Small>
            <Row>
              {SPEAKING_PROMPTS.filter((p) => p.task === t).map((p) => (
                <Chip
                  key={p.id}
                  label={p.prompt_en.split(/[.:?]/)[0]!.slice(0, 40)}
                  onPress={() => router.push({ pathname: '/speaking/solo/[promptId]', params: { promptId: p.id } })}
                />
              ))}
            </Row>
          </View>
        ))}
      </Card>

      {state.speaking.length ? (
        <Card>
          <H2>Recent sessions</H2>
          {state.speaking.slice(0, 8).map((s) => {
            const p = SPEAKING_PROMPTS.find((x) => x.id === s.promptId);
            return (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                onPress={() =>
                  router.push(
                    s.endedAt || s.mode === 'solo'
                      ? { pathname: '/speaking/review/[id]', params: { id: s.id } }
                      : { pathname: '/speaking/session/[id]', params: { id: s.id } },
                  )
                }
              >
                <Row style={{ justifyContent: 'space-between', paddingVertical: space.xs }}>
                  <Small>
                    Task {s.task} · {p?.prompt_en.slice(0, 40) ?? s.promptId} · {new Date(s.startedAt).toLocaleDateString()}
                  </Small>
                  <Badge label={s.feedback ? 'Feedback' : s.endedAt ? 'Ended' : 'In progress'} tone={s.feedback ? 'success' : 'muted'} />
                </Row>
              </Pressable>
            );
          })}
        </Card>
      ) : null}
      <Notice>{UNREVIEWED_NOTE}</Notice>
    </Screen>
  );
}
