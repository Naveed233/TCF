import { useAudioPlayer } from 'expo-audio';
import { Redirect } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Pause, Play } from '@/components/icons';
import { Body, Button, Card, Chip, ErrorText, H2, IconButton, Notice, Row, Screen, Small, Title } from '@/components/ui';
import { JUZ_AMMA, LONGER_SURAHS, loadSurah, loadSurahList, loadWordByWord, QURAN_SOURCES, type Surah, type SurahMeta, type Word } from '@/lib/quran';
import { activeProfile } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, courseColors, font, fonts, lineHeight, radius, space } from '@/lib/theme';

export default function Quran() {
  const { state } = useStore();
  const profile = activeProfile(state);
  if (!profile) return <Redirect href="/onboarding" />;
  if (profile.courseId !== 'ar-quran') return <Redirect href="/" />;
  const surahs = profile.levelId === 'longer' ? LONGER_SURAHS : JUZ_AMMA;
  return <QuranReader key={`${profile.id}:${profile.levelId}`} surahNumbers={surahs} />;
}

function QuranReader({ surahNumbers }: { surahNumbers: number[] }) {
  const tint = courseColors['ar-quran'];
  const [list, setList] = useState<SurahMeta[] | null>(null);
  const [selected, setSelected] = useState<number>(surahNumbers[surahNumbers.length - 1]!); // start with a short surah
  const [surah, setSurah] = useState<{ n: number; data: Surah } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [showTranslation, setShowTranslation] = useState(true);
  const [showWords, setShowWords] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [words, setWords] = useState<{ n: number; data: Map<number, Word[]> | null } | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [continuous, setContinuous] = useState(true);
  const player = useAudioPlayer(null);

  useEffect(() => {
    loadSurahList().then(setList, () => undefined); // names are optional; numbers still work
  }, []);

  useEffect(() => {
    let alive = true;
    loadSurah(selected).then(
      (data) => alive && setSurah({ n: selected, data }),
      () => alive && setError('Could not load this surah. Check your connection and try again.'),
    );
    return () => {
      alive = false;
    };
  }, [selected, attempt]);

  useEffect(() => {
    if (!showWords) return;
    let alive = true;
    loadWordByWord(selected).then(
      (data) => alive && setWords({ n: selected, data }),
      () => alive && setWords({ n: selected, data: null }),
    );
    return () => {
      alive = false;
    };
  }, [selected, showWords]);

  const current = surah?.n === selected ? surah.data : null;
  const currentWords = words?.n === selected ? words.data : undefined;

  function playAyah(i: number) {
    const url = current?.ayahs[i]?.audio;
    if (!url) return;
    player.replace({ uri: url });
    player.play();
    setPlaying(i);
  }

  // Continuous recitation: when a verse ends, the next one starts. The listener reads the
  // latest values through a ref so it never acts on a stale surah.
  const latest = useRef({ playing, continuous, current, playAyah });
  useEffect(() => {
    latest.current = { playing, continuous, current, playAyah };
  });
  useEffect(() => {
    const sub = player.addListener('playbackStatusUpdate', (s) => {
      if (!s.didJustFinish) return;
      const { playing: i, continuous: on, current: surahNow, playAyah: play } = latest.current;
      if (i === null || !surahNow) return;
      if (on && i + 1 < surahNow.ayahs.length) play(i + 1);
      else setPlaying(null);
    });
    return () => sub.remove();
  }, [player]);

  const name = (n: number) => list?.find((s) => s.number === n);
  return (
    <Screen>
      <Title>Quran</Title>
      <Row>
        {[...surahNumbers].reverse().map((n) => (
          <Chip
            key={n}
            label={name(n) ? `${n} · ${name(n)!.englishName}` : `Surah ${n}`}
            selected={n === selected}
            onPress={() => {
              player.pause();
              setPlaying(null);
              setError(null);
              setSelected(n);
            }}
          />
        ))}
      </Row>

      {!current && !error ? (
        <Row>
          <ActivityIndicator color={tint.text} />
          <Small>Loading surah {selected}…</Small>
        </Row>
      ) : null}
      {error && !current ? (
        <Card>
          <ErrorText>{error}</ErrorText>
          <Button
            label="Try again"
            variant="secondary"
            onPress={() => {
              setError(null);
              setAttempt((a) => a + 1);
            }}
          />
        </Card>
      ) : null}

      {current ? (
        <>
          <Card style={{ backgroundColor: tint.soft, borderColor: tint.soft, boxShadow: 'none' }}>
            <Text style={[styles.arabicTitle, { color: tint.text }]}>{current.meta.name}</Text>
            <H2>
              {current.meta.number}. {current.meta.englishName}
            </H2>
            <Small>
              {current.meta.englishNameTranslation} · {current.meta.numberOfAyahs} verses
            </Small>
            <Row>
              <Chip label="Translation" selected={showTranslation} onPress={() => setShowTranslation((v) => !v)} />
              <Chip label="Translator's notes" selected={showNotes} onPress={() => setShowNotes((v) => !v)} />
              <Chip label="Word by word" selected={showWords} onPress={() => setShowWords((v) => !v)} />
              <Chip label="Continuous recitation" selected={continuous} onPress={() => setContinuous((v) => !v)} />
            </Row>
            <Button
              label={playing === null ? 'Recite from the start' : 'Stop recitation'}
              icon={playing === null ? Play : Pause}
              onPress={() => {
                if (playing === null) playAyah(0);
                else {
                  player.pause();
                  setPlaying(null);
                }
              }}
            />
          </Card>

          {showWords && currentWords === null ? <Small>Word-by-word meanings are not available right now.</Small> : null}

          {current.ayahs.map((a, i) => (
            <Card key={a.number} style={playing === i ? { borderColor: tint.text, borderWidth: 2 } : undefined}>
              <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                <View style={[styles.number, { backgroundColor: tint.soft }]}>
                  <Text style={[styles.numberText, { color: tint.text }]}>{a.number}</Text>
                </View>
                <IconButton
                  icon={playing === i ? Pause : Play}
                  label={playing === i ? `Pause verse ${a.number}` : `Play verse ${a.number}`}
                  color={tint.text}
                  onPress={() => {
                    if (playing === i) {
                      player.pause();
                      setPlaying(null);
                    } else playAyah(i);
                  }}
                />
              </Row>
              <Text style={styles.arabic}>{a.arabic}</Text>
              {showWords && currentWords?.get(a.number)?.length ? (
                <View style={styles.words}>
                  {currentWords.get(a.number)!.map((w, k) => (
                    <View key={k} style={styles.word}>
                      <Text style={styles.wordArabic}>{w.arabic}</Text>
                      <Text style={styles.wordMeaning}>{w.meaning}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              {showTranslation ? <Body>{a.english}</Body> : null}
              {showTranslation && showNotes && a.notes ? <Small>{a.notes}</Small> : null}
            </Card>
          ))}
        </>
      ) : null}

      <Notice>
        {QURAN_SOURCES.text}. {QURAN_SOURCES.translation}. {QURAN_SOURCES.recitation}. {QURAN_SOURCES.via}. Please check with a teacher you trust.
      </Notice>
    </Screen>
  );
}

const styles = StyleSheet.create({
  arabicTitle: { fontFamily: 'AmiriQuran_400Regular', fontSize: 30, lineHeight: 52, writingDirection: 'rtl', textAlign: 'right' },
  arabic: { fontFamily: 'AmiriQuran_400Regular', fontSize: 28, lineHeight: 60, color: colors.text, writingDirection: 'rtl', textAlign: 'right' },
  number: { minWidth: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  numberText: { fontFamily: fonts.bold, fontSize: font.small },
  words: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: space.sm },
  word: { alignItems: 'center', backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: space.xs },
  wordArabic: { fontFamily: 'AmiriQuran_400Regular', fontSize: 20, lineHeight: 38, color: colors.text },
  wordMeaning: { fontSize: font.caption, lineHeight: lineHeight.caption, color: colors.muted, fontFamily: fonts.regular, maxWidth: 120, textAlign: 'center' },
});
