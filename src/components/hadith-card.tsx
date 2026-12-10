import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { CaretDown, CaretRight } from '@/components/icons';
import { Badge, Body, Card, Label, Small } from '@/components/ui';
import type { Hadith } from '@/lib/islamic';
import { colors, font, fonts, lineHeight, space } from '@/lib/theme';

/** One hadith from HadeethEnc.com, shown exactly as stored: tap the title to open it. */
export function HadithCard({ hadith, url, open, onToggle }: { hadith: Hadith; url: string; open: boolean; onToggle: () => void }) {
  const Caret = open ? CaretDown : CaretRight;
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={hadith.title}
        onPress={onToggle}
        style={styles.header}
      >
        <Text style={styles.title}>{hadith.title}</Text>
        <Caret size={20} color={colors.muted} />
      </Pressable>
      {open ? (
        <View style={{ gap: space.md }}>
          {hadith.hadeeth_ar ? <Text style={styles.arabic}>{hadith.hadeeth_ar}</Text> : null}
          <Body>{hadith.hadeeth}</Body>
          <View style={styles.meta}>
            <Badge label={hadith.grade} tone="success" />
            <Small>{hadith.attribution}</Small>
          </View>
          {hadith.explanation ? (
            <View style={{ gap: space.xs }}>
              <Label>Explanation</Label>
              <Body>{hadith.explanation}</Body>
            </View>
          ) : null}
          {hadith.hints?.length ? (
            <View style={{ gap: space.xs }}>
              <Label>Lessons</Label>
              {hadith.hints.map((h, i) => (
                <Body key={i}>{`• ${h}`}</Body>
              ))}
            </View>
          ) : null}
          <Text accessibilityRole="link" style={styles.link} onPress={() => void Linking.openURL(url)}>
            {`Source: HadeethEnc.com, hadith ${hadith.id}`}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, minHeight: 44 },
  title: { flex: 1, fontSize: font.large, lineHeight: lineHeight.large, color: colors.heading, fontFamily: fonts.semibold },
  arabic: { fontFamily: 'AmiriQuran_400Regular', fontSize: 22, lineHeight: 46, color: colors.text, writingDirection: 'rtl', textAlign: 'right' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  link: { fontSize: font.small, lineHeight: lineHeight.small, color: colors.primary, fontFamily: fonts.semibold, textDecorationLine: 'underline' },
});
