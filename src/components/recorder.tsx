import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { Circle, Pause, Play, Square } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { formatSeconds } from '@core/index';

import { Button, ErrorText, Row, Small } from '@/components/ui';
import { space } from '@/lib/theme';

const MAX_SECONDS = 6 * 60;

/** Records one answer. Audio stays on the device (no upload in this version). */
export function Recorder({ onRecorded }: { onRecorded: (uri: string) => void }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recState = useAudioRecorderState(recorder, 500);
  const [error, setError] = useState<string | null>(null);
  const seconds = Math.floor((recState.durationMillis ?? 0) / 1000);

  async function start() {
    setError(null);
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      setError('Microphone permission is needed to record your answer.');
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  }

  async function stop() {
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    if (recorder.uri) onRecorded(recorder.uri);
  }

  if (recState.isRecording && seconds >= MAX_SECONDS) void stop();

  return (
    <View style={{ gap: space.sm }}>
      <Row>
        {recState.isRecording ? (
          <Button label={`Stop (${formatSeconds(seconds)})`} icon={Square} variant="danger" onPress={stop} />
        ) : (
          <Button label="Record" icon={Circle} onPress={start} />
        )}
      </Row>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Small>Recordings stay on this device.</Small>
    </View>
  );
}

export function RecordingPlayer({ uri, label }: { uri: string; label: string }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  return (
    <Row>
      <Button
        label={label}
        icon={status.playing ? Pause : Play}
        variant="secondary"
        onPress={() => {
          if (status.playing) player.pause();
          else {
            if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration)) player.seekTo(0);
            player.play();
          }
        }}
      />
    </Row>
  );
}
