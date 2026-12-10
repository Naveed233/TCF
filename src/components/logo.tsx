import { StyleSheet, Text, View } from 'react-native';
import { Path, Svg } from 'react-native-svg';

import { Coco } from '@/components/coco';
import { brand, weight } from '@/lib/theme';

/** Parléo wordmark: Coco, the name with a red accent, and a brush underline. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="Parléo">
      <Coco mood="happy" size={size * 1.7} />
      <View>
        <Text style={[styles.word, { fontSize: size, lineHeight: size * 1.2 }]}>
          Parl<Text style={{ color: brand.red }}>é</Text>o
        </Text>
        <Svg width={size * 3.4} height={size * 0.32} viewBox="0 0 100 10" style={{ marginTop: -size * 0.12 }}>
          <Path d="M3 7 Q40 1 97 4" fill="none" stroke={brand.red} strokeWidth={3.2} strokeLinecap="round" />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  word: { color: brand.navy, ...weight.bold, letterSpacing: -0.3 },
});
