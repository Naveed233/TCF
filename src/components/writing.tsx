import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ACCENT_KEYS, PHRASE_CATEGORIES, PHRASES, wordRangeStatus, type Phrase } from '@core/index';

import { Body, Button, Chip, H2, ProgressBar, Row, Small } from '@/components/ui';
import { colors, font, radius, space } from '@/lib/theme';

export function AccentBar({ onKey }: { onKey: (char: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.accentRow}>
      {ACCENT_KEYS.map((k) => (
        <Pressable key={k} onPress={() => onKey(k)} accessibilityRole="button" accessibilityLabel={`Insert ${k}`} style={styles.accentKey}>
          <Text style={styles.accentText}>{k}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function WordCounter({ count, range }: { count: number; range: readonly [number, number] }) {
  const status = wordRangeStatus(count, range);
  const tone = status === 'ok' ? 'success' : status === 'over' ? 'danger' : 'warning';
  const label = status === 'ok' ? 'In range' : status === 'over' ? 'Too long' : 'Too short';
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Small>
          {count} words · target {range[0]}–{range[1]}
        </Small>
        <Small style={{ color: tone === 'success' ? colors.success : tone === 'danger' ? colors.danger : colors.warning, fontWeight: '600' }}>
          {label}
        </Small>
      </Row>
      <ProgressBar value={count / range[1]} tone={tone} />
    </View>
  );
}

const CATEGORY_LABELS: Record<(typeof PHRASE_CATEGORIES)[number], string> = {
  opening: 'Openings',
  sequence: 'Order',
  cause: 'Cause',
  consequence: 'Consequence',
  contrast: 'Contrast',
  opinion: 'Opinion',
  example: 'Examples',
  closing: 'Endings',
  asking: 'Asking',
  reacting: 'Reacting',
};

export function PhraseList({
  skill,
  favourites,
  onToggleFavourite,
  onInsert,
}: {
  skill: 'EE' | 'EO';
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onInsert?: (phrase: Phrase) => void;
}) {
  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const categories = useMemo(
    () => PHRASE_CATEGORIES.filter((c) => PHRASES.some((p) => p.category === c && p.skills.includes(skill))),
    [skill],
  );
  const list = PHRASES.filter((p) => p.skills.includes(skill))
    .filter((p) => category === 'all' || (category === 'fav' ? favourites.includes(p.id) : p.category === category))
    .filter((p) => !query || `${p.fr} ${p.en}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.nclc - b.nclc);

  return (
    <View style={{ flex: 1, gap: space.sm }}>
      <TextInput
        placeholder="Search phrases (FR or EN)"
        value={query}
        onChangeText={setQuery}
        style={styles.search}
        accessibilityLabel="Search phrases"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
        <Chip label="All" selected={category === 'all'} onPress={() => setCategory('all')} />
        <Chip label="★ Favourites" selected={category === 'fav'} onPress={() => setCategory('fav')} />
        {categories.map((c) => (
          <Chip key={c} label={CATEGORY_LABELS[c]} selected={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Small>No phrases here yet.</Small>}
        renderItem={({ item }) => (
          <View style={styles.phrase}>
            <View style={{ flex: 1 }}>
              <Body>{item.fr}</Body>
              <Small>
                {item.en} · NCLC {item.nclc}+
              </Small>
            </View>
            <Pressable
              onPress={() => onToggleFavourite(item.id)}
              accessibilityRole="button"
              accessibilityLabel={favourites.includes(item.id) ? 'Remove from favourites' : 'Add to favourites'}
              style={styles.iconButton}
            >
              <Text style={{ fontSize: 18 }}>{favourites.includes(item.id) ? '★' : '☆'}</Text>
            </Pressable>
            {onInsert ? (
              <Pressable onPress={() => onInsert(item)} accessibilityRole="button" accessibilityLabel="Insert phrase" style={styles.iconButton}>
                <Text style={{ fontSize: 18, color: colors.primary }}>＋</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      />
    </View>
  );
}

export function PhraseSheet(props: {
  visible: boolean;
  onClose: () => void;
  skill: 'EE' | 'EO';
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onInsert?: (phrase: Phrase) => void;
}) {
  return (
    <Modal visible={props.visible} animationType="slide" transparent onRequestClose={props.onClose}>
      <View style={styles.sheetBackdrop}>
        <View style={styles.sheet}>
          <Row style={{ justifyContent: 'space-between' }}>
            <H2>Phrase bank</H2>
            <Button label="Close" variant="ghost" onPress={props.onClose} />
          </Row>
          <PhraseList {...props} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  accentRow: { gap: space.xs, paddingVertical: space.xs },
  accentKey: {
    minWidth: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accentText: { fontSize: font.large, color: colors.text },
  search: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.card,
    fontSize: font.body,
  },
  phrase: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: {
    height: '80%',
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
    width: '100%',
    maxWidth: 700,
    alignSelf: 'center',
  },
});
