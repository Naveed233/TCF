import { useAudioPlayer } from 'expo-audio';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { HadithList } from '@/components/hadith-list';
import { CaretDown, CaretRight, Pause, Play } from '@/components/icons';
import { Body, Card, ErrorText, IconButton, Notice, Row, Screen, Segmented, Small, Title } from '@/components/ui';
import { QURANIC_DUAS, type QuranicDua } from '@/lib/islamic';
import { loadSurah, QURAN_SOURCES, type Surah } from '@/lib/quran';
import { activeProfile } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, courseColors, font, fonts, lineHeight, space } from '@/lib/theme';

type Source = 'quran' | 'sunnah';

export default function Duas() {
  const { state } = useStore();
  const profile = activeProfile(state);
  const [source, setSource] = useState<Source>('quran');
  if (!profile) return <Redirect href="/onboarding" />;
  if (profile.courseId !== 'ar-quran') return <Redirect href="/" />;
  return (
    <Screen>
      <Title>Duas</Title>
      <Segmented
        options={[
          { value: 'quran', label: 'From the Quran' },
          { value: 'sunnah', label: 'From the Sunnah' },
        ]}
        value={source}
        onChange={setSource}
      />
      {source === 'quran' ? <QuranicDuas /> : <HadithList key={profile.id} name="duas-hadith" profileId={profile.id} />}
    </Screen>
  );
}

function QuranicDuas() {
  const [open, setOpen] = useState<number | null>(null);
  const player = useAudioPlayer(null);
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => {
    const sub = player.addListener('playbackStatusUpdate', (s) => {
      if (s.didJustFinish) setPlaying(null);
    });
    return () => sub.remove();
  }, [player]);

  function play(key: string, url: string) {
    if (playing === key) {
      player.pause();
      setPlaying(null);
      return;
    }
    player.replace({ uri: url });
    player.play();
    setPlaying(key);
  }

  return (
    <>
      <Small>Supplications in the Quran, with their verses and meaning. Tap one to open it.</Small>
      {QURANIC_DUAS.map((d, i) => (
        <DuaCard key={`${d.surah}:${d.from}`} dua={d} open={open === i} onToggle={() => setOpen(open === i ? null : i)} playing={playing} onPlay={play} />
      ))}
      <Notice>
        {`${QURAN_SOURCES.text}. ${QURAN_SOURCES.translation}. ${QURAN_SOURCES.recitation}. The short titles are this app's own. Please check with a teacher you trust.`}
      </Notice>
    </>
  );
}

function DuaCard({
  dua,
  open,
  onToggle,
  playing,
  onPlay,
}: {
  dua: QuranicDua;
  open: boolean;
  onToggle: () => void;
  playing: string | null;
  onPlay: (key: string, url: string) => void;
}) {
  const [surah, setSurah] = useState<Surah | null>(null);
  const [error, setError] = useState(false);
  const to = dua.to ?? dua.from;
  const ref = `${dua.surah}:${dua.from}${to > dua.from ? `–${to}` : ''}`;
  useEffect(() => {
    if (!open || surah) return;
    let alive = true;
    loadSurah(dua.surah).then(
      (s) => alive && setSurah(s),
      () => alive && setError(true),
    );
    return () => {
      alive = false;
    };
  }, [open, surah, dua.surah]);

  const Caret = open ? CaretDown : CaretRight;
  const verses = surah?.ayahs.filter((a) => a.number >= dua.from && a.number <= to) ?? [];
  const tint = courseColors['ar-quran'];
  return (
    <Card>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={dua.title} onPress={onToggle} style={styles.header}>
        <View style={{ flex: 1, gap: space.xxs }}>
          <Text style={styles.title}>{dua.title}</Text>
          <Small>{surah ? `${surah.meta.englishName} ${ref}` : `Surah ${ref}`}</Small>
        </View>
        <Caret size={20} color={colors.muted} />
      </Pressable>
      {open && !surah && !error ? <ActivityIndicator color={tint.text} /> : null}
      {open && error ? <ErrorText>Could not load these verses. Check your connection and try again.</ErrorText> : null}
      {open
        ? verses.map((a) => {
            const key = `${dua.surah}:${a.number}`;
            return (
              <View key={key} style={{ gap: space.sm }}>
                <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  <Small>{key}</Small>
                  <IconButton
                    icon={playing === key ? Pause : Play}
                    label={playing === key ? `Pause verse ${key}` : `Play verse ${key}`}
                    color={tint.text}
                    onPress={() => onPlay(key, a.audio)}
                  />
                </Row>
                <Text style={styles.arabic}>{a.arabic}</Text>
                <Body>{a.english}</Body>
              </View>
            );
          })
        : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 },
  title: { fontSize: font.large, lineHeight: lineHeight.large, color: colors.heading, fontFamily: fonts.semibold },
  arabic: { fontFamily: 'AmiriQuran_400Regular', fontSize: 26, lineHeight: 56, color: colors.text, writingDirection: 'rtl', textAlign: 'right' },
});
