import { COURSE_IDS, COURSES, courseLevel, nextCourseLevel } from '../src/courses';

describe('courses', () => {
  it('has the three family courses with the agreed scope', () => {
    expect(COURSE_IDS.sort()).toEqual(['ar-quran', 'es', 'ja']);
    expect(COURSES.ja.levels.map((l) => l.id)).toEqual(['N3', 'N2', 'N1']);
    expect(COURSES.ja.skills).toEqual(['speaking', 'listening', 'reading']);
    expect(COURSES.es.locale).toBe('es-ES');
    expect(COURSES.es.levels.map((l) => l.id)).toEqual(['starter', 'A1', 'A2', 'B1', 'B2']);
    expect(COURSES.es.skills).toEqual(['lessons', 'speaking', 'listening']);
  });

  it('gives the Quran course no conversation partner and right-to-left text', () => {
    expect(COURSES['ar-quran'].skills).toEqual(['quran', 'duas', 'hadith']);
    expect(COURSES['ar-quran'].levels.map((l) => l.id)).toEqual(['juz-amma', 'longer']);
    expect(COURSES['ar-quran'].partner).toBeUndefined();
    expect(COURSES['ar-quran'].skills).not.toContain('speaking');
    expect(COURSES['ar-quran'].direction).toBe('rtl');
  });

  it('lets only the lowest levels show a recording’s text before answering', () => {
    const early = (id: 'ja' | 'es') => COURSES[id].levels.filter((l) => l.listenWithText).map((l) => l.id);
    expect(early('ja')).toEqual(['N3']);
    expect(early('es')).toEqual(['starter', 'A1']);
  });

  it('has unique level ids per course', () => {
    for (const id of COURSE_IDS) {
      const ids = COURSES[id].levels.map((l) => l.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('finds levels and the next level', () => {
    expect(courseLevel('ja', 'N2')?.label).toBe('JLPT N2');
    expect(courseLevel('ja', 'N5')).toBeUndefined();
    expect(nextCourseLevel('ja', 'N3')?.id).toBe('N2');
    expect(nextCourseLevel('ja', 'N1')).toBeNull();
    expect(nextCourseLevel('es', 'B2')).toBeNull();
    expect(nextCourseLevel('es', 'nope')).toBeNull();
  });
});
