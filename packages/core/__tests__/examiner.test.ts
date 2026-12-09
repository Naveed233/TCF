import { examinerProfile, speakingPrompt } from '../src/content';
import { afterDirective, nextDirective, scriptedLine, speakingTiming, type DirectiveInput, type ExamTurn } from '../src/examiner';
import { conversationMetrics } from '../src/speaking-metrics';

const professional = examinerProfile('professional')!;
const curious = examinerProfile('curious')!;
const reserved = examinerProfile('reserved')!;
const t1 = speakingPrompt('eo-t1-parcours')!;
const t2 = speakingPrompt('eo-t2-appartement')!;
const t3 = speakingPrompt('eo-t3-teletravail')!;

const at = '2026-12-09T10:00:00Z';
const ex = (text: string): ExamTurn => ({ speaker: 'examiner', text, at });
const me = (text: string, responseDelayMs?: number): ExamTurn => ({ speaker: 'learner', text, at, responseDelayMs });
const longAnswer = (n: number) => Array.from({ length: n }, (_, i) => `mot${i}`).join(' ');

const base = (over: Partial<DirectiveInput>): DirectiveInput => ({
  task: 1,
  profile: professional,
  prompt: t1,
  turns: [],
  elapsedSeconds: 0,
  firedTwistIds: [],
  challengesUsed: 0,
  ...over,
});

describe('speakingTiming', () => {
  it('uses the task specs', () => {
    expect(speakingTiming(1)).toEqual({ prepSeconds: 0, talkSeconds: 120 });
    expect(speakingTiming(2)).toEqual({ prepSeconds: 120, talkSeconds: 210 });
    expect(speakingTiming(3)).toEqual({ prepSeconds: 0, talkSeconds: 270 });
  });
});

describe('nextDirective', () => {
  it('opens an empty conversation', () => {
    expect(nextDirective(base({}))).toEqual({ kind: 'open' });
  });

  it('refuses to speak twice in a row', () => {
    expect(() => nextDirective(base({ turns: [ex('Bonjour')] }))).toThrow(/Waiting for the learner/);
  });

  it('refuses a prompt from another task', () => {
    expect(() => nextDirective(base({ task: 2 }))).toThrow(/task 1/);
  });

  it('closes when time is almost up', () => {
    expect(nextDirective(base({ turns: [ex('Q'), me(longAnswer(20))], elapsedSeconds: 111 }))).toEqual({ kind: 'close' });
    expect(nextDirective(base({ turns: [ex('Q'), me(longAnswer(20))], elapsedSeconds: 100 })).kind).not.toBe('close');
  });

  it('task 1: asks to develop short answers', () => {
    expect(nextDirective(base({ turns: [ex('Q'), me('Je suis ingénieur.')] }))).toEqual({ kind: 'follow-up', focus: 'develop' });
  });

  it('task 1: interrupts very long (likely memorised) answers, per profile', () => {
    const turns = [ex('Q'), me(longAnswer(120))];
    expect(nextDirective(base({ turns, profile: curious }))).toEqual({ kind: 'interrupt' });
    expect(nextDirective(base({ turns, profile: professional })).kind).toBe('follow-up');
    expect(nextDirective(base({ turns: [ex('Q'), me(longAnswer(500))], profile: reserved })).kind).toBe('follow-up');
  });

  it('task 1: curious examiner digs into details', () => {
    expect(nextDirective(base({ turns: [ex('Q'), me(longAnswer(30))], profile: curious }))).toEqual({
      kind: 'follow-up',
      focus: 'detail',
    });
  });

  it('task 2: answers, then fires twists on schedule, each once', () => {
    const turns: ExamTurn[] = [ex('Bonjour'), me('Quel est le loyer ?')];
    const input = base({ task: 2, prompt: t2, turns });
    expect(nextDirective(input)).toEqual({ kind: 'answer' });

    const turns2 = [...turns, ex('1 250 $'), me('Le chauffage est compris ?')];
    const first = nextDirective({ ...input, turns: turns2 });
    expect(first).toEqual({ kind: 'twist', twistId: 'autre-candidat' });

    const state = afterDirective({ firedTwistIds: [], challengesUsed: 0 }, first);
    const turns3 = [...turns2, ex('Oui…'), me('Et le métro ?')];
    expect(nextDirective({ ...input, turns: turns3, firedTwistIds: state.firedTwistIds })).toEqual({ kind: 'answer' });

    const turns5 = [...turns3, ex('5 min'), me('Animaux ?'), ex('Chats'), me('Parking ?')];
    expect(nextDirective({ ...input, turns: turns5, firedTwistIds: state.firedTwistIds })).toEqual({ kind: 'twist', twistId: 'date' });

    const all = ['autre-candidat', 'date'];
    const turns9 = [...turns5, ex('50 $'), me('a ?'), ex('b'), me('c ?'), ex('d'), me('e ?')];
    expect(nextDirective({ ...input, turns: turns9, firedTwistIds: all })).toEqual({ kind: 'answer' });
  });

  it('task 3: challenges developed answers with the next angle, then asks to develop', () => {
    const input = base({ task: 3, prompt: t3, turns: [ex('Q'), me(longAnswer(40))] });
    expect(nextDirective(input)).toEqual({ kind: 'challenge', followUp: t3.followUps[0] });
    expect(nextDirective({ ...input, challengesUsed: 1 })).toEqual({ kind: 'challenge', followUp: t3.followUps[1] });
    expect(nextDirective({ ...input, challengesUsed: t3.followUps.length })).toEqual({ kind: 'follow-up', focus: 'develop' });
    expect(nextDirective({ ...input, turns: [ex('Q'), me('Oui.')] })).toEqual({ kind: 'follow-up', focus: 'develop' });
  });
});

describe('conversationMetrics', () => {
  it('measures learner turns only', () => {
    const turns = [
      ex('Bonjour, présentez-vous.'),
      me('Je travaille dans une banque depuis cinq ans et j’aime beaucoup mon travail.', 1200),
      ex('Pourquoi ?'),
      me('Parce que.', 3000),
      ex('Et vos collègues ?'),
      me('Mes collègues sont sympas, je travaille dans une banque avec eux.', null as unknown as undefined),
    ];
    const m = conversationMetrics(turns);
    expect(m.learnerTurns).toBe(3);
    expect(m.shortAnswers).toBe(2);
    expect(m.longestTurnWords).toBe(13);
    expect(m.avgResponseDelayMs).toBe(2100);
    expect(m.questionsAsked).toBe(0);
  });

  it('flags a phrase repeated in 3+ turns, ignoring filler-only phrases', () => {
    const turns = [
      me('À mon avis, le télétravail est pratique.'),
      me('Et à mon avis, il fait gagner du temps.'),
      me('Je pense que, à mon avis, c’est mieux.'),
      me('Je pense que oui, je pense que.'),
    ];
    expect(conversationMetrics(turns).repeatedPhrases).toEqual(['à mon avis']);
  });

  it('counts questions (task 2)', () => {
    const m = conversationMetrics([me('Quel est le loyer ?'), me('Est-ce que le chauffage est compris'), me('Merci.')]);
    expect(m.questionsAsked).toBe(2);
  });

  it('handles an empty conversation', () => {
    expect(conversationMetrics([])).toMatchObject({ learnerTurns: 0, avgWordsPerTurn: 0, avgResponseDelayMs: null });
  });
});

describe('scriptedLine (offline examiner)', () => {
  it('opens every task and closes', () => {
    expect(scriptedLine({ kind: 'open' }, t1, 0)).toContain(t1.prompt_fr);
    expect(scriptedLine({ kind: 'open' }, t3, 0)).toContain(t3.prompt_fr);
    expect(scriptedLine({ kind: 'open' }, t2, 0)).toContain('questions');
    expect(scriptedLine({ kind: 'close' }, t1, 3)).toContain('terminée');
  });
  it('uses the prompt follow-ups for new questions and challenges', () => {
    expect(scriptedLine({ kind: 'follow-up', focus: 'new-question' }, t1, 1)).toBe(t1.followUps[0]);
    expect(scriptedLine({ kind: 'follow-up', focus: 'new-question' }, t1, 2)).toBe(t1.followUps[1]);
    expect(scriptedLine({ kind: 'challenge', followUp: 'Objection ?' }, t3, 1)).toBe('Objection ?');
  });
  it('cannot answer role-play questions without the AI', () => {
    expect(scriptedLine({ kind: 'answer' }, t2, 1)).toBeNull();
    expect(scriptedLine({ kind: 'twist', twistId: 'date' }, t2, 1)).toBeNull();
  });
});
