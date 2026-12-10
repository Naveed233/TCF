import { ComingSoon } from '@/components/coming-soon';

export default function Speak() {
  return (
    <ComingSoon
      skill="speaking"
      title="Speak"
      plan={{
        ja: ['Talk with an AI partner in Japanese at your JLPT level (polite form)', 'Speak with your microphone or type', 'Show the English meaning and corrections for each turn'],
        es: ['Talk with an AI partner in Spanish from Spain (tú and vosotros)', 'Speak with your microphone or type', 'Gentle corrections and English meaning on tap'],
      }}
    />
  );
}
