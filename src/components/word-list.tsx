import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ListeningWord } from '@core/index';

import { SpeakerHigh } from '@/components/icons';
import { speakText } from '@/lib/speech';
import { colors, font, fonts, lineHeight, radius, space } from '@/lib/theme';

/** Key words with reading and meaning; tap a word to hear it slowly. */
export function WordList({ words, locale }: { words: readonly ListeningWord[]; locale: string }) {
  return (
    <View style={styles.list}>
      {words.map((w) => (
        <Pressable
          key={w.word}
          accessibilityRole="button"
          accessibilityLabel={`Hear ${w.word}: ${w.meaning}`}
          onPress={() => speakText(w.word, locale, undefined, 0.75)}
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceAlt }]}
        >
          <SpeakerHigh size={18} color={colors.muted} />
          <View style={styles.word}>
            <Text style={styles.wordText}>{w.word}</Text>
            {w.reading && w.reading !== w.word ? <Text style={styles.reading}>{w.reading}</Text> : null}
          </View>
          <Text style={styles.meaning}>{w.meaning}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.xxs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, paddingHorizontal: space.sm, borderRadius: radius.md, minHeight: 44 },
  word: { flexBasis: '42%', flexShrink: 0 },
  wordText: { fontSize: font.large, lineHeight: lineHeight.large, color: colors.text, fontFamily: fonts.semibold },
  reading: { fontSize: font.small, lineHeight: lineHeight.small, color: colors.muted, fontFamily: fonts.regular },
  meaning: { flex: 1, fontSize: font.body, lineHeight: lineHeight.body, color: colors.muted, fontFamily: fonts.regular },
});
