import { checkSpoken, spokenTokens } from '../src/spoken';

describe('checkSpoken', () => {
  it('ignores case, accents and punctuation', () => {
    expect(checkSpoken('¿Cómo te llamas?', 'como te llamas').ok).toBe(true);
    expect(checkSpoken('Muy bien, gracias. ¿Y tú?', 'muy bien gracias y tu').score).toBe(1);
  });

  it('accepts your own name in place of the example name', () => {
    expect(checkSpoken('Me llamo Ana. ¿Y tú?', 'me llamo Sara y tú').ok).toBe(true);
  });

  it('fails a different sentence and an empty attempt', () => {
    expect(checkSpoken('Un café con leche, por favor.', 'me gusta el cine').ok).toBe(false);
    expect(checkSpoken('Hola, buenos días.', '').ok).toBe(false);
  });

  it('matches number words with the digits recognisers return', () => {
    expect(spokenTokens('Tengo treinta y cinco años')).toEqual(['tengo', '3', '5', 'anos']);
    expect(checkSpoken('Tengo treinta años.', 'Tengo 30 años').ok).toBe(true);
    expect(checkSpoken('Es el seis, uno, dos, tres, cuatro, cinco.', 'es el 612 345').ok).toBe(true);
    expect(checkSpoken('Es el seis, uno, dos, tres, cuatro, cinco.', 'es el 6 1 2 3 4 5').score).toBe(1);
  });

  it('lists the words that were not heard', () => {
    expect(checkSpoken('Sí, tengo una hermana.', 'si tengo').missing).toEqual(['una', 'hermana']);
  });

  it('needs most of the sentence, not one word of it', () => {
    expect(checkSpoken('No, gracias. ¿Cuánto es?', 'gracias').ok).toBe(false);
  });
});
