import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { countWords, formatSeconds, TASK_SPECS, writingSet, type Feedback, type Phrase } from '@core/index';

import { Books, Eraser, Pause, Play, Sparkle, Timer, Translate } from '@/components/icons';
import { AccentBar, PhraseList, PhraseSheet, WordCounter } from '@/components/writing';
import { Body, Button, Card, CheckItem, Chip, ErrorText, H2, Label, Notice, Row, Screen, Segmented, Small, UNREVIEWED_NOTE } from '@/components/ui';
import { callFunction, syncInsert } from '@/lib/backend';
import { uuid } from '@/lib/ids';
import { draftKey, type WritingSubmission } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, font, fonts, lineHeight, radius, skillColors, space, weight, WIDE_BREAKPOINT } from '@/lib/theme';
import { useCountdown } from '@/lib/useTimer';

const CHECKS = [
  'I answered every point in the instructions',
  'The register fits the reader (tu / vous)',
  'I used linking words',
  'I re-read agreements and verb endings',
];

export default function WritingEditor() {
  const params = useLocalSearchParams<{ setId: string; task?: string }>();
  const set = writingSet(params.setId);
  const task = (Number(params.task) || 1) as 1 | 2 | 3;
  const { state, dispatch } = useStore();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;

  const key = draftKey(params.setId, task);
  const text = state.drafts[key]?.text ?? '';
  const savedAt = state.drafts[key]?.updatedAt;
  // Selection is remembered with the text it belongs to; if the text changed since (e.g. no
  // selection event was fired), we insert at the end instead of a stale position.
  const [selection, setSelection] = useState({ start: text.length, end: text.length, forText: text });
  const [showEnglish, setShowEnglish] = useState(false);
  const [phrasesOpen, setPhrasesOpen] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useCountdown(TASK_SPECS.writing.totalMinutes * 60);

  if (!set) {
    return (
      <Screen>
        <ErrorText>Writing set not found.</ErrorText>
      </Screen>
    );
  }
  const t = set.tasks.find((x) => x.task === task)!;
  const spec = TASK_SPECS.writing.tasks.find((x) => x.task === task)!;
  const words = countWords(text);

  const setText = (value: string) => dispatch({ type: 'saveDraft', key, text: value, at: new Date().toISOString() });
  const insert = (snippet: string) => {
    const fresh = selection.forText === text;
    const start = fresh ? Math.min(selection.start, text.length) : text.length;
    const end = fresh ? Math.min(selection.end, text.length) : text.length;
    const next = text.slice(0, start) + snippet + text.slice(end);
    setText(next);
    const pos = start + snippet.length;
    setSelection({ start: pos, end: pos, forText: next });
  };
  const insertPhrase = (p: Phrase) => {
    const at = selection.forText === text ? selection.start : text.length;
    const needsSpace = at > 0 && !/\s$/.test(text.slice(0, at));
    insert((needsSpace ? ' ' : '') + p.fr.replace(/\s*…\s*/g, ' ').trim() + ' ');
    setPhrasesOpen(false);
  };

  async function getFeedback() {
    setBusy(true);
    setError(null);
    const result = await callFunction<{ feedback: Feedback; model: string; wordCount: number }>('grade-writing', {
      setId: params.setId,
      task,
      text,
      targetNclc: state.targetNclc,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    const submission: WritingSubmission = {
      id: uuid(),
      setId: params.setId,
      task,
      text,
      wordCount: result.data.wordCount,
      createdAt: new Date().toISOString(),
      feedback: result.data.feedback,
      model: result.data.model,
    };
    dispatch({ type: 'addWriting', submission });
    void syncInsert('submissions', {
      id: submission.id,
      skill: 'EE',
      task,
      prompt_id: `${params.setId}:${task}`,
      body: text,
      word_count: submission.wordCount,
      status: 'graded',
      feedback: submission.feedback,
      model: submission.model,
      graded_at: submission.createdAt,
    });
    router.push({ pathname: '/writing/feedback/[id]', params: { id: submission.id } });
  }

  const editor = (
    <View style={{ gap: space.md, flex: 1 }}>
      <Segmented skill="EE"
        options={set.tasks.map((x) => ({
          value: x.task,
          label: `Task ${x.task} · ${countWords(state.drafts[draftKey(set.id, x.task)]?.text ?? '')}w`,
        }))}
        value={task}
        onChange={(v) => router.setParams({ task: String(v) })}
      />

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>
            {spec.label} · suggested {spec.suggestedMinutes[0]}–{spec.suggestedMinutes[1]} min
          </Label>
          <Chip skill="EE"
            label={showEnglish ? 'Hide English' : 'Show English'}
            icon={Translate}
            selected={showEnglish}
            onPress={() => setShowEnglish((v) => !v)}
          />
        </Row>
        {t.task === 3 ? (
          <View style={{ gap: space.sm }}>
            <H2>{t.title_fr}</H2>
            <View style={styles.doc}>
              <Body>
                <Body style={{ fontFamily: fonts.semibold }}>Document 1 · </Body>
                {t.doc1_fr}
              </Body>
            </View>
            <View style={styles.doc}>
              <Body>
                <Body style={{ fontFamily: fonts.semibold }}>Document 2 · </Body>
                {t.doc2_fr}
              </Body>
            </View>
          </View>
        ) : null}
        <Body style={{ fontFamily: fonts.semibold }}>{t.prompt_fr}</Body>
        {showEnglish ? <Small>{t.prompt_en}</Small> : null}
      </Card>

      <View style={styles.editorBox}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSelectionChange={(e) => setSelection({ ...e.nativeEvent.selection, forText: text })}
          multiline
          placeholder="Écrivez votre texte ici…"
          placeholderTextColor={colors.subtle}
          style={styles.input}
          autoCorrect={false}
          spellCheck={false}
          autoCapitalize="sentences"
          textAlignVertical="top"
          accessibilityLabel={`Your answer for task ${task}`}
        />
        <View style={styles.toolbar}>
          <AccentBar onKey={insert} />
        </View>
        <View style={styles.editorFooter}>
          <WordCounter count={words} range={spec.words} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Small style={{ flexShrink: 1 }}>
              {savedAt ? `Saved on this device · ${new Date(savedAt).toLocaleTimeString()}` : 'Autosaves as you type'}
            </Small>
            <Row>
              {!wide ? <Button skill="EE" label="Phrases" icon={Books} variant="secondary" onPress={() => setPhrasesOpen(true)} /> : null}
              <Button skill="EE" label="Clear" icon={Eraser} variant="ghost" onPress={() => setText('')} disabled={!text} />
            </Row>
          </Row>
        </View>
      </View>

      <Card>
        <H2>Before you submit</H2>
        <View>
          {CHECKS.map((c) => (
            <CheckItem
              key={c}
              label={c}
              checked={checked.includes(c)}
              onToggle={() => setChecked((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))}
            />
          ))}
        </View>
        {error ? <ErrorText>{error}</ErrorText> : null}
        <Button skill="EE" label="Get AI feedback" icon={Sparkle} onPress={getFeedback} loading={busy} disabled={words < 5} />
        {words < 5 ? <Small>Write a few sentences first.</Small> : null}
        <Notice>{UNREVIEWED_NOTE}</Notice>
      </Card>
    </View>
  );

  return (
    <Screen maxWidth={1180}>
      <Stack.Screen
        options={{
          title: set.theme,
          headerRight: () => (
            <Row style={{ paddingRight: space.sm, flexWrap: 'nowrap' }}>
              <View style={styles.timer} accessibilityLabel={`Time left ${formatSeconds(timer.remaining)}`}>
                <Timer size={16} color={timer.remaining < 300 ? colors.danger : colors.muted} />
                <Text style={[styles.timerText, timer.remaining < 300 && { color: colors.danger }]}>{formatSeconds(timer.remaining)}</Text>
              </View>
              <Button skill="EE"
                label={timer.running ? 'Pause' : 'Start'}
                icon={timer.running ? Pause : Play}
                variant="ghost"
                onPress={timer.running ? timer.pause : timer.start}
              />
            </Row>
          ),
        }}
      />
      {wide ? (
        <View style={styles.wide}>
          <View style={{ flex: 2 }}>{editor}</View>
          <Card style={styles.sidePanel}>
            <H2>Phrase bank</H2>
            <PhraseList
              skill="EE"
              favourites={state.favouritePhrases}
              onToggleFavourite={(id) => dispatch({ type: 'toggleFavouritePhrase', id })}
              onInsert={insertPhrase}
            />
          </Card>
        </View>
      ) : (
        editor
      )}
      <PhraseSheet
        visible={phrasesOpen}
        onClose={() => setPhrasesOpen(false)}
        skill="EE"
        favourites={state.favouritePhrases}
        onToggleFavourite={(id) => dispatch({ type: 'toggleFavouritePhrase', id })}
        onInsert={insertPhrase}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  wide: { flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' },
  sidePanel: { flex: 1, height: 680 },
  doc: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: space.md },
  editorBox: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  input: {
    minHeight: 260,
    fontSize: font.large,
    lineHeight: lineHeight.large + 3,
    color: colors.text,
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
    paddingBottom: space.md,
    outlineColor: skillColors.EE.text,
    outlineOffset: -2,
  },
  toolbar: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg, paddingHorizontal: space.sm },
  editorFooter: { borderTopWidth: 1, borderTopColor: colors.border, padding: space.md, gap: space.sm },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
  },
  timerText: { fontSize: font.body, ...weight.semibold, color: colors.text, fontVariant: ['tabular-nums'] },
});
