/**
 * V2: guided Starter lessons for Spanish (Spain), for learners starting from zero. Each lesson
 * builds up in small steps: key words → phrases → a short dialogue (a Starter listening item,
 * shown with its text) → guided replies the learner chooses and then says out loud.
 * Original, AI-drafted, not yet reviewed by a teacher.
 */

export type LessonPhrase = { text: string; en: string };

/** The other person says `prompt`; the learner picks the reply that fits, then says it. */
export type GuidedReply = {
  prompt: string;
  promptEn: string;
  choices: readonly [string, string, string];
  choicesEn: readonly [string, string, string];
  answerIndex: 0 | 1 | 2;
  tip: string;
};

export type Lesson = {
  id: string;
  number: number;
  title: string;
  /** What the learner can do after the lesson. */
  goal: string;
  phrases: readonly LessonPhrase[];
  /** A Starter listening item: its key words are the lesson's words. */
  dialogueId: string;
  replies: readonly GuidedReply[];
};

export const STARTER_LESSONS: readonly Lesson[] = [
  {
    id: 'es-lesson-1',
    number: 1,
    title: 'Hello!',
    goal: 'Say hello and tell someone your name.',
    phrases: [
      { text: 'Hola, buenos días.', en: 'Hello, good morning.' },
      { text: '¿Cómo te llamas?', en: 'What’s your name?' },
      { text: 'Me llamo Ana. ¿Y tú?', en: 'My name is Ana. And you?' },
      { text: 'Encantada.', en: 'Nice to meet you. (A man says: encantado.)' },
    ],
    dialogueId: 'es-s1-hola',
    replies: [
      {
        prompt: 'Hola, buenos días.',
        promptEn: 'Hello, good morning.',
        choices: ['Hola, buenos días.', 'Son cuatro euros.', 'Me gusta el cine.'],
        choicesEn: ['Hello, good morning.', 'That’s four euros.', 'I like the cinema.'],
        answerIndex: 0,
        tip: 'Answer a greeting with the same greeting.',
      },
      {
        prompt: '¿Cómo te llamas?',
        promptEn: 'What’s your name?',
        choices: ['Me llamo Ana. ¿Y tú?', 'Muy bien, gracias.', 'Soy de Italia.'],
        choicesEn: ['My name is Ana. And you?', 'Very well, thanks.', 'I’m from Italy.'],
        answerIndex: 0,
        tip: 'Me llamo… = My name is… You can say your own name.',
      },
    ],
  },
  {
    id: 'es-lesson-2',
    number: 2,
    title: 'How are you?',
    goal: 'Ask how someone is, answer, and say goodbye.',
    phrases: [
      { text: '¿Qué tal?', en: 'How are you?' },
      { text: 'Muy bien, gracias. ¿Y tú?', en: 'Very well, thanks. And you?' },
      { text: 'Regular.', en: 'So-so.' },
      { text: '¡Hasta mañana!', en: 'See you tomorrow!' },
    ],
    dialogueId: 'es-s2-que-tal',
    replies: [
      {
        prompt: '¡Hola! ¿Qué tal?',
        promptEn: 'Hi! How are you?',
        choices: ['Muy bien, gracias. ¿Y tú?', 'Me llamo Pablo.', 'Un zumo, por favor.'],
        choicesEn: ['Very well, thanks. And you?', 'My name is Pablo.', 'A juice, please.'],
        answerIndex: 0,
        tip: '¿Qué tal? = How are you? Muy bien = very well.',
      },
      {
        prompt: 'Bueno, ¡hasta mañana!',
        promptEn: 'Well, see you tomorrow!',
        choices: ['¡Hasta mañana!', '¿De dónde eres?', 'Tengo dos hijos.'],
        choicesEn: ['See you tomorrow!', 'Where are you from?', 'I have two children.'],
        answerIndex: 0,
        tip: 'Say goodbye the same way: ¡Hasta mañana!',
      },
    ],
  },
  {
    id: 'es-lesson-3',
    number: 3,
    title: 'Numbers',
    goal: 'Count from 0 to 10, say a phone number and your age.',
    phrases: [
      { text: 'Cero, uno, dos, tres, cuatro, cinco.', en: '0, 1, 2, 3, 4, 5.' },
      { text: 'Seis, siete, ocho, nueve, diez.', en: '6, 7, 8, 9, 10.' },
      { text: '¿Cuál es tu número de teléfono?', en: 'What’s your phone number?' },
      { text: 'Tengo treinta años.', en: 'I’m thirty (years old).' },
    ],
    dialogueId: 'es-s3-numeros',
    replies: [
      {
        prompt: '¿Cuál es tu número de teléfono?',
        promptEn: 'What’s your phone number?',
        choices: ['Es el seis, uno, dos, tres, cuatro, cinco.', 'Tengo una hermana.', 'Allí, a la derecha.'],
        choicesEn: ['It’s six, one, two, three, four, five.', 'I have a sister.', 'Over there, on the right.'],
        answerIndex: 0,
        tip: 'Say the digits one by one: seis, uno, dos…',
      },
      {
        prompt: '¿Cuántos años tienes?',
        promptEn: 'How old are you?',
        choices: ['Tengo treinta años.', 'Son las tres.', 'Vivo en Madrid.'],
        choicesEn: ['I’m thirty.', 'It’s three o’clock.', 'I live in Madrid.'],
        answerIndex: 0,
        tip: 'In Spanish you “have” years: Tengo … años.',
      },
    ],
  },
  {
    id: 'es-lesson-4',
    number: 4,
    title: 'Where are you from?',
    goal: 'Say where you are from and where you live.',
    phrases: [
      { text: '¿De dónde eres?', en: 'Where are you from?' },
      { text: 'Soy de Italia.', en: 'I’m from Italy.' },
      { text: 'Vivo en Valencia.', en: 'I live in Valencia.' },
      { text: 'Hablo un poco de español.', en: 'I speak a little Spanish.' },
    ],
    dialogueId: 'es-s4-de-donde',
    replies: [
      {
        prompt: '¿De dónde eres?',
        promptEn: 'Where are you from?',
        choices: ['Soy de Italia.', 'Muy bien, gracias.', 'Un café, por favor.'],
        choicesEn: ['I’m from Italy.', 'Very well, thanks.', 'A coffee, please.'],
        answerIndex: 0,
        tip: 'Soy de… = I’m from…',
      },
      {
        prompt: '¿Hablas español?',
        promptEn: 'Do you speak Spanish?',
        choices: ['Sí, un poco.', 'Sí, a la derecha.', 'No, cinco.'],
        choicesEn: ['Yes, a little.', 'Yes, on the right.', 'No, five.'],
        answerIndex: 0,
        tip: 'Un poco = a little. A very useful answer!',
      },
    ],
  },
  {
    id: 'es-lesson-5',
    number: 5,
    title: 'At a bar',
    goal: 'Order a drink and something to eat, and ask the price.',
    phrases: [
      { text: 'Un zumo de naranja, por favor.', en: 'An orange juice, please.' },
      { text: 'Un café con leche, por favor.', en: 'A white coffee, please.' },
      { text: '¿Cuánto es?', en: 'How much is it?' },
      { text: 'La cuenta, por favor.', en: 'The bill, please.' },
    ],
    dialogueId: 'es-s5-bar',
    replies: [
      {
        prompt: '¿Qué te pongo?',
        promptEn: 'What can I get you?',
        choices: ['Un café con leche, por favor.', 'Me llamo Ana.', 'Soy de Italia.'],
        choicesEn: ['A white coffee, please.', 'My name is Ana.', 'I’m from Italy.'],
        answerIndex: 0,
        tip: 'Bar staff in Spain say ¿Qué te pongo? Answer with what you want + por favor.',
      },
      {
        prompt: '¿Algo más?',
        promptEn: 'Anything else?',
        choices: ['No, gracias. ¿Cuánto es?', 'Sí, tengo dos hijos.', 'Hasta mañana.'],
        choicesEn: ['No, thanks. How much is it?', 'Yes, I have two children.', 'See you tomorrow.'],
        answerIndex: 0,
        tip: '¿Algo más? = anything else? No, gracias = no, thanks.',
      },
    ],
  },
  {
    id: 'es-lesson-6',
    number: 6,
    title: 'Family',
    goal: 'Say who is in your family.',
    phrases: [
      { text: '¿Tienes hermanos?', en: 'Do you have brothers or sisters?' },
      { text: 'Tengo una hermana.', en: 'I have a sister.' },
      { text: 'Tengo dos hijos.', en: 'I have two children.' },
      { text: 'Mi marido se llama Juan.', en: 'My husband is called Juan.' },
    ],
    dialogueId: 'es-s6-familia',
    replies: [
      {
        prompt: '¿Tienes hijos?',
        promptEn: 'Do you have children?',
        choices: ['Sí, tengo dos hijos.', 'Sí, un zumo.', 'No, a la izquierda.'],
        choicesEn: ['Yes, I have two children.', 'Yes, a juice.', 'No, on the left.'],
        answerIndex: 0,
        tip: 'Tengo = I have. Hijos = children.',
      },
      {
        prompt: '¿Tienes hermanos?',
        promptEn: 'Do you have brothers or sisters?',
        choices: ['Sí, tengo una hermana.', 'Sí, me encanta.', 'Me llamo Carmen.'],
        choicesEn: ['Yes, I have a sister.', 'Yes, I love it.', 'My name is Carmen.'],
        answerIndex: 0,
        tip: 'Hermano = brother, hermana = sister, hermanos = brothers and sisters.',
      },
    ],
  },
  {
    id: 'es-lesson-7',
    number: 7,
    title: 'I like…',
    goal: 'Say what you like and don’t like.',
    phrases: [
      { text: 'Me gusta la música.', en: 'I like music.' },
      { text: 'No me gusta el fútbol.', en: 'I don’t like football.' },
      { text: '¿Te gusta el cine?', en: 'Do you like the cinema?' },
      { text: '¡Me encanta!', en: 'I love it!' },
    ],
    dialogueId: 'es-s7-me-gusta',
    replies: [
      {
        prompt: '¿Te gusta la música?',
        promptEn: 'Do you like music?',
        choices: ['Sí, me encanta.', 'Sí, son dos euros.', 'No, soy de Italia.'],
        choicesEn: ['Yes, I love it.', 'Yes, that’s two euros.', 'No, I’m from Italy.'],
        answerIndex: 0,
        tip: 'Me encanta = I love it.',
      },
      {
        prompt: '¿Te gusta el fútbol?',
        promptEn: 'Do you like football?',
        choices: ['No mucho.', 'Allí.', 'Encantada.'],
        choicesEn: ['Not much.', 'Over there.', 'Nice to meet you.'],
        answerIndex: 0,
        tip: 'No mucho = not much. Honest answers are fine!',
      },
    ],
  },
  {
    id: 'es-lesson-8',
    number: 8,
    title: 'Where is it?',
    goal: 'Ask where something is and understand left and right.',
    phrases: [
      { text: 'Perdona, ¿dónde está el baño?', en: 'Excuse me, where is the toilet?' },
      { text: 'A la derecha.', en: 'On the right.' },
      { text: 'A la izquierda.', en: 'On the left.' },
      { text: 'Todo recto.', en: 'Straight on.' },
    ],
    dialogueId: 'es-s8-donde-esta',
    replies: [
      {
        prompt: 'Hola, ¿te ayudo?',
        promptEn: 'Hi, can I help you?',
        choices: ['Sí, ¿dónde está el baño?', 'Sí, me llamo Pablo.', 'Sí, tengo una hermana.'],
        choicesEn: ['Yes, where is the toilet?', 'Yes, my name is Pablo.', 'Yes, I have a sister.'],
        answerIndex: 0,
        tip: '¿Dónde está…? = Where is…?',
      },
      {
        prompt: 'El baño está allí, a la derecha.',
        promptEn: 'The toilet is over there, on the right.',
        choices: ['Muchas gracias.', 'Encantado.', 'Un poco.'],
        choicesEn: ['Thank you very much.', 'Nice to meet you.', 'A little.'],
        answerIndex: 0,
        tip: 'Muchas gracias = thank you very much.',
      },
    ],
  },
];

/**
 * Reply choices in a stable shuffled order per reply (the right one is written first in the data),
 * so the answer is not always the first button.
 */
export function shuffledChoices(lessonId: string, replyIndex: number, reply: GuidedReply): { order: number[]; answerIndex: number } {
  let seed = replyIndex + 7;
  for (const ch of lessonId) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) | 0;
  const order = [0, 1, 2];
  for (let i = order.length - 1; i > 0; i--) {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9) | 0;
    const j = (seed >>> 0) % (i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return { order, answerIndex: order.indexOf(reply.answerIndex) };
}
