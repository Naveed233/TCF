import { ComingSoon } from '@/components/coming-soon';

export default function Listen() {
  return (
    <ComingSoon
      skill="listening"
      title="Listen"
      plan={{
        ja: ['Dialogues and announcements at your level, in natural voices', 'Questions after each recording, transcript and English after you answer', 'Slower playback'],
        es: ['Everyday dialogues from Spain in natural voices', 'Questions, transcript and English after you answer', 'Slower playback'],
        'ar-quran': ['Recitation by human reciters, verse by verse', 'Repeat a verse; follow the text while it plays'],
      }}
    />
  );
}
