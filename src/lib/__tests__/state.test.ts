import { activeProfile, initialState, MAX_PROFILES, migrate, reducer, type Profile } from '@/lib/state';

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

describe('migrate', () => {
  it('ignores V1 saves and garbage', () => {
    expect(migrate({ version: 1, targetNclc: 7 })).toEqual(initialState);
    expect(migrate(null)).toEqual(initialState);
    expect(migrate('x')).toEqual(initialState);
  });

  it('drops invalid learners and repairs the active id', () => {
    const s = migrate({
      version: 2,
      profiles: [ja, { ...es, courseId: 'fr' }, { ...es, id: 'p3', levelId: 'N3' }],
      activeProfileId: 'gone',
      voiceOn: false,
    });
    expect(s.profiles.map((p) => p.id)).toEqual(['p1']);
    expect(s.activeProfileId).toBe('p1');
    expect(s.voiceOn).toBe(false);
  });
});
