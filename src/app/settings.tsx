import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';

import { ArrowSquareOut, Trash } from '@/components/icons';
import { Badge, Body, Button, Card, Chip, ErrorText, H2, Notice, Row, Screen, Small } from '@/components/ui';
import { backendConfigured, deleteAccount, ensureSession } from '@/lib/backend';
import { useStore } from '@/lib/store';

const RESOURCES = [
  { name: 'FEI: official TCF Canada page and sample tests', url: 'https://www.france-education-international.fr/test/tcf-canada?langue=fr' },
  { name: 'IRCC: language test equivalency charts', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/standard-requirements/language-requirements/test-equivalency-charts.html' },
  { name: 'TV5MONDE: Apprendre le français', url: 'https://apprendre.tv5monde.com/' },
  { name: 'RFI: Français facile', url: 'https://francaisfacile.rfi.fr/' },
];

export default function Settings() {
  const { state, dispatch } = useStore();
  const [userId, setUserId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (backendConfigured) void ensureSession().then(setUserId);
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
        <H2>Target level</H2>
        <Row>
          {[4, 5, 6, 7, 8, 9, 10].map((t) => (
            <Chip key={t} label={`NCLC ${t}`} selected={state.targetNclc === t} onPress={() => dispatch({ type: 'setTarget', target: t })} />
          ))}
        </Row>
      </Card>

      <Card>
        <H2>Examiner voice</H2>
        <Row>
          <Chip label="Voice on" selected={state.voiceOn} onPress={() => dispatch({ type: 'setVoice', on: true })} />
          <Chip label="Voice off" selected={!state.voiceOn} onPress={() => dispatch({ type: 'setVoice', on: false })} />
        </Row>
        <Small>Uses your device’s French voice. Install a French (Canada) voice in your phone settings for the best accent.</Small>
      </Card>

      <Card>
        <H2>Account</H2>
        {backendConfigured ? (
          <>
            <Badge label={userId ? 'Signed in (guest account)' : 'Not connected'} tone={userId ? 'success' : 'warning'} />
            <Small>
              You use a guest account: no email needed. Your progress is linked to this device. Account upgrade (email) comes in a later
              version.
            </Small>
          </>
        ) : (
          <>
            <Badge label="Offline build: data stays on this device" tone="warning" />
            <Small>AI feedback and the AI examiner need the server set up (see README).</Small>
          </>
        )}
      </Card>

      <Card tone="danger">
        <H2>Delete my data</H2>
        <Body>
          Deletes your progress on this device{backendConfigured ? ', your guest account, your saved answers and recordings on the server' : ''}. This
          cannot be undone.
        </Body>
        {error ? <ErrorText>{error}</ErrorText> : null}
        {confirming ? (
          <Row>
            <Button label="Yes, delete everything" icon={Trash} variant="danger" onPress={deleteEverything} loading={busy} />
            <Button label="Cancel" variant="ghost" onPress={() => setConfirming(false)} />
          </Row>
        ) : (
          <Button label="Delete my data" icon={Trash} variant="danger" onPress={() => setConfirming(true)} />
        )}
      </Card>

      <Card>
        <H2>Free resources (official and public)</H2>
        {RESOURCES.map((r) => (
          <Button key={r.url} label={r.name} icon={ArrowSquareOut} variant="ghost" style={{ justifyContent: 'flex-start' }} onPress={() => Linking.openURL(r.url)} />
        ))}
      </Card>

      <Card>
        <H2>About</H2>
        <Small>
          Unofficial practice app. TCF is a trademark of France Éducation international (FEI). Not affiliated with FEI or IRCC. Practice
          content is original and AI-drafted, not yet reviewed by a teacher. AI scores are estimates, not official results.
        </Small>
        <Small>Writing and speaking rubric adapted from Objectif NCLC, READ FRANCE SAS, CC BY 4.0 (creativecommons.org/licenses/by/4.0), modified.</Small>
        <Small>IRCC score tables: canada.ca, retrieved 2026-12-09. Check the official pages before relying on them.</Small>
      </Card>
      <Notice>Version 0.1.0</Notice>
    </Screen>
  );
}
