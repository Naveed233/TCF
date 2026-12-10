import { activeProfile, initialState, MAX_PROFILES, migrate, reducer, resultsFor, type Profile } from '@/lib/state';

const ja: Profile = { id: 'p1', name: 'Naveed', courseId: 'ja', levelId: 'N3', createdAt: '2026-12-10' };
const es: Profile = { id: 'p2', name: 'Wife', courseId: 'es', levelId: 'A1', createdAt: '2026-12-10' };

describe('profiles', () => {
  it('adding a learner makes them active', () => {
    const s = reducer(reducer(initialState, { type: 'addProfile', profile: ja }), { type: 'addProfile', profile: es });
    expect(s.profiles.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(activeProfile(s)?.id).toBe('p2');
  });

  it('switching only accepts existing learners', () => {
    const s = reducer(reducer(initialState, { type: 'addProfile', profile: ja }), { type: 'addProfile', profile: es });
    expect(activeProfile(reducer(s, { type: 'switchProfile', id: 'p1' }))?.id).toBe('p1');
    expect(reducer(s, { type: 'switchProfile', id: 'nope' })).toBe(s);
  });

  it('removing the active learner falls back to the first one left', () => {
    let s = reducer(reducer(initialState, { type: 'addProfile', profile: ja }), { type: 'addProfile', profile: es });
    s = reducer(s, { type: 'removeProfile', id: 'p2' });
    expect(s.activeProfileId).toBe('p1');
    s = reducer(s, { type: 'removeProfile', id: 'p1' });
    expect(s.activeProfileId).toBeNull();
    expect(activeProfile(s)).toBeNull();
  });

  it('levels must belong to the learner’s course', () => {
    const s = reducer(initialState, { type: 'addProfile', profile: ja });
    expect(reducer(s, { type: 'setLevel', profileId: 'p1', levelId: 'N2' }).profiles[0]!.levelId).toBe('N2');
    expect(reducer(s, { type: 'setLevel', profileId: 'p1', levelId: 'B1' }).profiles[0]!.levelId).toBe('N3');
  });

  it(`caps learners at ${MAX_PROFILES}`, () => {
    let s = initialState;
    for (let i = 0; i < MAX_PROFILES + 2; i++) s = reducer(s, { type: 'addProfile', profile: { ...ja, id: `p${i}` } });
    expect(s.profiles).toHaveLength(MAX_PROFILES);
  });
});

describe('results', () => {
  const base = reducer(reducer(initialState, { type: 'addProfile', profile: ja }), { type: 'addProfile', profile: es });
  const r = (profileId: string, itemId: string, correct: boolean, at = '2026-12-10T00:00:00Z') => ({ type: 'recordResult' as const, result: { profileId, itemId, correct, at } });

  it('keep the latest answer per learner and item, separately per learner', () => {
    let s = reducer(base, r('p1', 'ja-n3-station', false));
    s = reducer(s, r('p1', 'ja-n3-station', true, '2026-12-10T01:00:00Z'));
    s = reducer(s, r('p2', 'es-a1-cafe', true));
    expect(resultsFor(s, 'p1').get('ja-n3-station')?.correct).toBe(true);
    expect(resultsFor(s, 'p1').size).toBe(1);
    expect(resultsFor(s, 'p2').get('es-a1-cafe')?.correct).toBe(true);
  });

  it('go when their learner is removed', () => {
    let s = reducer(base, r('p1', 'x', true));
    s = reducer(s, r('p2', 'y', true));
    s = reducer(s, { type: 'removeProfile', id: 'p1' });
    expect(s.results.map((x) => x.itemId)).toEqual(['y']);
  });
});

describe('migrate', () => {
  it('ignores V1 saves and garbage', () => {
    expect(migrate({ version: 1, targetNclc: 7 })).toEqual(initialState);
    expect(migrate(null)).toEqual(initialState);
    expect(migrate('x')).toEqual(initialState);
  });

  it('drops invalid learners and repairs the active id', () => {
    const s = migrate({
      version: 2,
      profiles: [ja, { ...es, courseId: 'fr' }, { ...es, id: 'p3', levelId: 7 }, null],
      activeProfileId: 'gone',
      voiceOn: false,
    });
    expect(s.profiles.map((p) => p.id)).toEqual(['p1']);
    expect(s.activeProfileId).toBe('p1');
    expect(s.voiceOn).toBe(false);
    expect(s.results).toEqual([]);
  });

  it('keeps a learner whose level no longer exists, with their progress, at the course’s first level', () => {
    const parent: Profile = { id: 'p4', name: 'Abbu', courseId: 'ar-quran', levelId: 'vocabulary', createdAt: '2026-12-10' };
    const s = migrate({
      version: 2,
      profiles: [parent, { ...es, levelId: 'N3' }],
      activeProfileId: 'p4',
      results: [{ profileId: 'p4', itemId: 'h1', correct: true, at: 't' }],
    });
    expect(s.profiles.map((p) => [p.id, p.levelId])).toEqual([['p4', 'juz-amma'], ['p2', 'starter']]);
    expect(s.activeProfileId).toBe('p4');
    expect(s.results.map((x) => x.itemId)).toEqual(['h1']);
  });

  it('keeps valid results of known learners only', () => {
    const s = migrate({
      version: 2,
      profiles: [ja],
      activeProfileId: 'p1',
      results: [
        { profileId: 'p1', itemId: 'a', correct: true, at: 't' },
        { profileId: 'ghost', itemId: 'b', correct: true, at: 't' },
        { profileId: 'p1', itemId: 'c', correct: 'yes', at: 't' },
      ],
    });
    expect(s.results.map((x) => x.itemId)).toEqual(['a']);
  });
});
