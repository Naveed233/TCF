import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { HadithCard } from '@/components/hadith-card';
import { Button, Card, Chip, ErrorText, Notice, Row, Small } from '@/components/ui';
import { hadithResultId, hadithUrl, loadHadithSet, type HadithSet, type HadithSetName } from '@/lib/islamic';
import { resultsFor } from '@/lib/state';
import { useStore } from '@/lib/store';
import { courseColors } from '@/lib/theme';

/** A HadeethEnc set with category filters; opening a hadith counts it as read for this learner. */
export function HadithList({ name, profileId }: { name: HadithSetName; profileId: string }) {
  const { state, dispatch } = useStore();
  const read = resultsFor(state, profileId);
  const [set, setSet] = useState<HadithSet | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [category, setCategory] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadHadithSet(name).then(
      (s) => alive && setSet(s),
      () => alive && setError(true),
    );
    return () => {
      alive = false;
    };
  }, [name, attempt]);

  if (!set) {
    return error ? (
      <Card>
        <ErrorText>Could not load the hadith. Check your internet connection and try again.</ErrorText>
        <Button
          label="Try again"
          variant="secondary"
          onPress={() => {
            setError(false);
            setAttempt((a) => a + 1);
          }}
        />
      </Card>
    ) : (
      <Row>
        <ActivityIndicator color={courseColors['ar-quran'].text} />
        <Small>Loading…</Small>
      </Row>
    );
  }

  const ids = category ? set.categories.find((c) => c.id === category)!.hadeethIds : set.order;
  const readCount = set.order.filter((id) => read.has(hadithResultId(name, id))).length;
  function toggle(id: string) {
    if (open === id) {
      setOpen(null);
      return;
    }
    setOpen(id);
    if (!read.has(hadithResultId(name, id))) {
      dispatch({ type: 'recordResult', result: { profileId, itemId: hadithResultId(name, id), correct: true, at: new Date().toISOString() } });
    }
  }

  return (
    <>
      <Small>{`${readCount} of ${set.order.length} opened`}</Small>
      <Row>
        <Chip label={`All (${set.order.length})`} selected={category === null} onPress={() => setCategory(null)} />
        {set.categories.map((c) => (
          <Chip key={c.id} label={`${c.title} (${c.hadeethIds.length})`} selected={category === c.id} onPress={() => setCategory(c.id)} />
        ))}
      </Row>
      {ids.map((id) => (
        <HadithCard key={id} hadith={set.items[id]!} url={hadithUrl(set, id)} open={open === id} onToggle={() => toggle(id)} />
      ))}
      <Notice>
        {`From ${set.source.name} (hadeethenc.com): hadith, translation, explanation and lessons, shown unchanged. Downloaded ${set.source.fetchedAt.slice(0, 10)}. Please check with a teacher you trust.`}
      </Notice>
    </>
  );
}
