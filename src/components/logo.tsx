import { StyleSheet, Text, View } from 'react-native';
import { Path, Svg } from 'react-native-svg';

import { Coco } from '@/components/coco';
import { BRAND } from '@/lib/brand';
import { brand, colors, weight } from '@/lib/theme';

/** Wordmark: Coco, the name, a brush underline and the tagline. */
export function Logo({ size = 20 }: { size?: number }) {
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel={BRAND.full}>
      <Coco mood="happy" size={size * 1.8} />
      <View>
        <Text style={[styles.word, { fontSize: size, lineHeight: size * 1.15 }]}>{BRAND.name}</Text>
        <Svg width={size * 4} height={size * 0.3} viewBox="0 0 100 10" style={{ marginTop: -size * 0.1 }}>
          <Path d="M3 7 Q40 1 97 4" fill="none" stroke={brand.red} strokeWidth={3.2} strokeLinecap="round" />
        </Svg>
        <Text style={[styles.tagline, { fontSize: size * 0.55, lineHeight: size * 0.7 }]}>{BRAND.tagline}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  word: { color: brand.navy, ...weight.bold, letterSpacing: -0.2 },
  tagline: { color: colors.muted, ...weight.semibold },
});
