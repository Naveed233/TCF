import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { COURSES } from '@core/index';

import { CourseBadge } from '@/components/course';
import { Plus, Trash } from '@/components/icons';
import { Badge, Body, Button, Card, Chip, ErrorText, H2, Notice, Row, Screen, Small } from '@/components/ui';
import { backendConfigured, deleteAccount, ensureSession } from '@/lib/backend';
import { BRAND } from '@/lib/brand';
import { activeProfile } from '@/lib/state';
import { useStore } from '@/lib/store';
import { space } from '@/lib/theme';

export default function Settings() {
  const { state, dispatch } = useStore();
  const current = activeProfile(state);
  const [userId, setUserId] = useState<string | null>(null);
  const [connection, setConnection] = useState<'connecting' | 'connected' | 'failed'>('connecting');
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!backendConfigured) return;
    void ensureSession().then((id) => {
      setUserId(id);
      setConnection(id ? 'connected' : 'failed');
    });
  }, []);

  async function deleteEverything() {
    setBusy(true);
    setError(null);
    if (backendConfigured && userId) {
      const result = await deleteAccount();
      if (!result.ok) {
        setBusy(false);
        setError(result.error.message);
        return;
      }
    }
    dispatch({ type: 'reset' });
    setBusy(false);
    router.replace('/onboarding');
  }

  return (
    <Screen>
      <Card>
        <H2>Learners on this device</H2>
        {state.profiles.map((p) => (
          <View key={p.id} style={{ gap: space.xs }}>
            <Row style={{ flexWrap: 'nowrap' }}>
              <CourseBadge courseId={p.courseId} size={40} />
              <View style={{ flex: 1 }}>
                <Body>{p.name}</Body>
                <Small>
                  {COURSES[p.courseId].name} · {COURSES[p.courseId].levels.find((l) => l.id === p.levelId)?.label}
                </Small>
              </View>
              {p.id === current?.id ? (
                <Badge label="Active" tone="success" />
              ) : (
                <Button label="Switch" variant="ghost" onPress={() => dispatch({ type: 'switchProfile', id: p.id })} />
              )}
            </Row>
            {removing === p.id ? (
              <Row>
                <Button
                  label={`Remove ${p.name}`}
                  variant="danger"
                  onPress={() => {
                    dispatch({ type: 'removeProfile', id: p.id });
                    setRemoving(null);
                    if (state.profiles.length === 1) router.replace('/onboarding');
                  }}
                />
                <Button label="Cancel" variant="ghost" onPress={() => setRemoving(null)} />
              </Row>
            ) : (
              <Button label="Remove" icon={Trash} variant="ghost" style={{ alignSelf: 'flex-start' }} onPress={() => setRemoving(p.id)} />
            )}
          </View>
        ))}
        <Button label="Add a learner" icon={Plus} variant="secondary" onPress={() => router.push('/onboarding')} />
      </Card>

      <Card>
        <H2>Voice</H2>
        <Row>
          <Chip label="Voice on" selected={state.voiceOn} onPress={() => dispatch({ type: 'setVoice', on: true })} />
          <Chip label="Voice off" selected={!state.voiceOn} onPress={() => dispatch({ type: 'setVoice', on: false })} />
        </Row>
        <Small>Spoken replies use your device&apos;s voice for each language. Install Japanese, Spanish (Spain) or Arabic voices in your phone settings for the best sound.</Small>
      </Card>

      <Card>
        <H2>Account</H2>
        {backendConfigured ? (
          <Badge
            label={connection === 'connected' ? 'Signed in (guest account)' : connection === 'connecting' ? 'Connecting…' : 'Not connected'}
            tone={connection === 'connected' ? 'success' : connection === 'connecting' ? 'muted' : 'warning'}
          />
        ) : (
          <Badge label="Offline build: data stays on this device" tone="warning" />
        )}
        <Small>No email needed. Progress is saved on this device.</Small>
      </Card>

      <Card tone="danger">
        <H2>Delete all data</H2>
        <Body>Deletes every learner and all progress on this device{backendConfigured ? ', and the guest account on the server' : ''}. This cannot be undone.</Body>
        {error ? <ErrorText>{error}</ErrorText> : null}
        {confirming ? (
          <Row>
            <Button label="Yes, delete everything" icon={Trash} variant="danger" onPress={deleteEverything} loading={busy} />
            <Button label="Cancel" variant="ghost" onPress={() => setConfirming(false)} />
          </Row>
        ) : (
          <Button label="Delete all data" icon={Trash} variant="danger" onPress={() => setConfirming(true)} />
        )}
      </Card>

      <Notice>{BRAND.full} · private family app · version 2.0.0-dev</Notice>
    </Screen>
  );
}
