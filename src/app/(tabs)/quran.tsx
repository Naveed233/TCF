import { ComingSoon } from '@/components/coming-soon';

export default function Quran() {
  return (
    <ComingSoon
      skill="quran"
      title="Quran"
      plan={{
        'ar-quran': [
          "Surah by surah, starting with Juz' Amma",
          'Arabic text from Tanzil (exact, unchanged), word-by-word meanings, English translation',
          'Recitation by human reciters',
          'Review of the most common Quranic words',
        ],
      }}
    />
  );
}
