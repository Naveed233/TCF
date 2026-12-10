import { ComingSoon } from '@/components/coming-soon';

export default function Read() {
  return (
    <ComingSoon
      skill="reading"
      title="Read"
      plan={{ ja: ['Short graded texts at your JLPT level', 'Furigana and word meanings on tap', 'Questions to check understanding; missed words go to review'] }}
    />
  );
}
