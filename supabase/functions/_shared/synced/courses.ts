/**
 * V2 (private family app): the courses. Each course has its own ordered levels and the skills
 * it trains. Deterministic data only: the AI writes words, this decides structure.
 */
export type CourseId = 'ja' | 'es' | 'ar-quran';
export type CourseSkill = 'lessons' | 'speaking' | 'listening' | 'reading' | 'quran' | 'duas' | 'hadith';

export type CourseLevel = {
  id: string;
  label: string;
  description: string;
  /** Fits a level switch button. */
  short?: string;
  /** Scaffold for the lowest levels: the recording's text can be shown before answering. */
  listenWithText?: boolean;
};

export type Course = {
  id: CourseId;
  name: string;
  nativeName: string;
  /** BCP 47 tag for speech (voices, recognition). */
  locale: string;
  direction: 'ltr' | 'rtl';
  /** Ordered from first to last. */
  levels: readonly CourseLevel[];
  skills: readonly CourseSkill[];
  /** Coco's greeting, in the course language with its English meaning. */
  greeting: { text: string; en: string };
  /** How the AI conversation partner speaks; absent when the course has no conversation. */
  partner?: { register: string; notes: string };
  exam?: string;
};

export const COURSES: Record<CourseId, Course> = {
  ja: {
    id: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    locale: 'ja-JP',
    direction: 'ltr',
    levels: [
      { id: 'N3', label: 'JLPT N3', description: 'Everyday topics at near-natural speed; kanji with furigana on tap.', listenWithText: true },
      { id: 'N2', label: 'JLPT N2', description: 'News, work and opinions at natural speed.' },
      { id: 'N1', label: 'JLPT N1', description: 'Complex, abstract and formal Japanese.' },
    ],
    skills: ['speaking', 'listening', 'reading'],
    greeting: { text: 'こんにちは！今日も一緒に練習しましょう。', en: "Hello! Let's practise together today." },
    partner: {
      register: 'Polite form (です/ます) by default; casual only when the learner asks.',
      notes: 'Use vocabulary and grammar at the learner’s JLPT level; one short question at a time.',
    },
    exam: 'JLPT',
  },
  es: {
    id: 'es',
    name: 'Spanish (Spain)',
    nativeName: 'Español',
    locale: 'es-ES',
    direction: 'ltr',
    levels: [
      {
        id: 'starter',
        label: 'Starter · First steps',
        short: 'Starter',
        description: 'From zero: guided lessons with words, phrases, short dialogues and replies to say.',
        listenWithText: true,
      },
      { id: 'A1', label: 'A1 · Beginner', description: 'Greetings, yourself, numbers, everyday phrases.', listenWithText: true },
      { id: 'A2', label: 'A2 · Elementary', description: 'Shopping, plans, past events, directions.' },
      { id: 'B1', label: 'B1 · Intermediate', description: 'Stories, opinions, travel and work situations.' },
      { id: 'B2', label: 'B2 · Upper intermediate', description: 'Debates, news and natural conversation.' },
    ],
    skills: ['lessons', 'speaking', 'listening'],
    greeting: { text: '¡Hola! ¿Practicamos un poco hoy?', en: 'Hi! Shall we practise a little today?' },
    partner: {
      register: 'Castilian Spanish from Spain: tú and vosotros, Spain vocabulary (coche, móvil, ordenador).',
      notes: 'Short, clear sentences at the learner’s level; gently recast mistakes.',
    },
    exam: 'DELE',
  },
  'ar-quran': {
    id: 'ar-quran',
    name: 'Quran & Sunnah',
    nativeName: 'القرآن والسنة',
    locale: 'ar',
    direction: 'rtl',
    levels: [
      { id: 'juz-amma', label: "Juz' Amma", description: 'The short surahs (78–114): recitation, translation, notes and word-by-word meaning.' },
      { id: 'longer', label: 'Longer surahs', short: 'Long surahs', description: 'Surahs 1–77: recitation, translation, notes and word-by-word meaning.' },
    ],
    // Understanding, not speaking Arabic: the Quran, duas and hadith, each with English meaning.
    skills: ['quran', 'duas', 'hadith'],
    greeting: { text: 'السَّلَامُ عَلَيْكُمْ', en: 'Peace be upon you.' },
  },
};

export const COURSE_IDS = Object.keys(COURSES) as CourseId[];

export function courseLevel(courseId: CourseId, levelId: string): CourseLevel | undefined {
  return COURSES[courseId].levels.find((l) => l.id === levelId);
}

/** The level after this one, or null at the last level (or for an unknown level). */
export function nextCourseLevel(courseId: CourseId, levelId: string): CourseLevel | null {
  const levels = COURSES[courseId].levels;
  const i = levels.findIndex((l) => l.id === levelId);
  return i >= 0 && i < levels.length - 1 ? levels[i + 1]! : null;
}
