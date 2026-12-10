import { Redirect } from 'expo-router';

import { HadithList } from '@/components/hadith-list';
import { Screen, Small, Title } from '@/components/ui';
import { activeProfile } from '@/lib/state';
import { useStore } from '@/lib/store';

export default function HadithScreen() {
  const { state } = useStore();
  const profile = activeProfile(state);
  if (!profile) return <Redirect href="/onboarding" />;
  if (profile.courseId !== 'ar-quran') return <Redirect href="/" />;
  return (
    <Screen>
      <Title>Hadith</Title>
      <Small>Authentic hadith with their meaning, a short explanation and lessons. Tap a hadith to open it.</Small>
      <HadithList key={profile.id} name="hadith" profileId={profile.id} />
    </Screen>
  );
}
