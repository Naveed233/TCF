import { McqItemSchema, ProvenanceSchema, SpeakingPromptSchema, WritingSetSchema } from '../src/schemas';

const provenance = {
  source: 'ai-drafted',
  model: 'claude-opus-5-5',
  createdAt: '2026-12-09',
  license: 'original',
  attribution: null,
  status: 'draft',
  reviewedBy: null,
  reviewedAt: null,
} as const;

const item = {
  id: 'ce-test-1',
  section: 'CE',
  cefr: 'B1',
  targetNclc: 5,
  topic: 'housing',
  passage: 'Appartement à louer, 900 $ par mois, chauffage compris.',
  question: 'Que comprend le loyer ?',
  options: ['Le chauffage', "L'électricité", 'Internet', 'Le stationnement'],
  answerIndex: 0,
  explanation: 'The notice says "chauffage compris": heating is included.',
  glossary: [{ term: 'chauffage', meaning: 'heating' }],
  provenance,
};

describe('McqItemSchema', () => {
  it('accepts a valid item', () => {
    expect(McqItemSchema.safeParse(item).success).toBe(true);
  });
  it.each([
    ['duplicate options', { options: ['A', 'a', 'B', 'C'] }],
    ['CE without passage', { passage: undefined }],
    ['CE with a script', { script: 'Bonjour' }],
    ['answer index out of range', { answerIndex: 4 }],
    ['level not matching CEFR', { targetNclc: 8 }],
    ['id prefix not matching section', { id: 'co-test-1' }],
    ['short explanation', { explanation: 'Because.' }],
  ])('rejects %s', (_name, patch) => {
    expect(McqItemSchema.safeParse({ ...item, ...patch }).success).toBe(false);
  });
});

const coItem = {
  ...item,
  id: 'co-test-1',
  section: 'CO',
  passage: undefined,
  script: "Allô, Paul ? C'est Sophie. D'accord, je t'attends.",
  lines: [
    { voice: 'female', text: "Allô, Paul ? C'est Sophie." },
    { voice: 'male', text: "D'accord, je t'attends." },
  ],
};

describe('McqItemSchema: listening speaker lines', () => {
  it('accepts lines that join to the script', () => {
    expect(McqItemSchema.safeParse(coItem).success).toBe(true);
  });
  it.each([
    ['CO without lines', { lines: undefined }],
    ['lines that change a word', { lines: [{ voice: 'female', text: "Allô, Paul ? C'est Marie." }, coItem.lines[1]] }],
    ['lines that drop a turn', { lines: [coItem.lines[0]] }],
    ['an unknown voice', { lines: [{ voice: 'robot', text: coItem.script }] }],
  ])('rejects %s', (_name, patch) => {
    expect(McqItemSchema.safeParse({ ...coItem, ...patch }).success).toBe(false);
  });
  it('rejects speaker lines on a reading item', () => {
    expect(McqItemSchema.safeParse({ ...item, lines: coItem.lines }).success).toBe(false);
  });
});

describe('ProvenanceSchema', () => {
  it('rejects licences outside the allowlist', () => {
    expect(ProvenanceSchema.safeParse({ ...provenance, license: 'CC-BY-NC' }).success).toBe(false);
  });
  it('requires attribution for non-original licences', () => {
    expect(ProvenanceSchema.safeParse({ ...provenance, license: 'CC-BY-SA' }).success).toBe(false);
    expect(ProvenanceSchema.safeParse({ ...provenance, license: 'CC-BY-SA', attribution: 'Wikipédia' }).success).toBe(true);
  });
  it('requires a reviewer for reviewed content', () => {
    expect(ProvenanceSchema.safeParse({ ...provenance, status: 'reviewed' }).success).toBe(false);
    expect(
      ProvenanceSchema.safeParse({ ...provenance, status: 'reviewed', reviewedBy: 'A. B.', reviewedAt: '2026-12-10' }).success,
    ).toBe(true);
  });
  it('requires the model name for AI-drafted content', () => {
    expect(ProvenanceSchema.safeParse({ ...provenance, model: null }).success).toBe(false);
  });
});

describe('WritingSetSchema', () => {
  const set = {
    id: 'ee-test',
    theme: 'Travail',
    tasks: [
      { task: 1, prompt_fr: 'Écrivez un message.', prompt_en: 'Write a message.' },
      { task: 2, prompt_fr: 'Écrivez un article.', prompt_en: 'Write an article.' },
      { task: 3, title_fr: 'Titre', doc1_fr: 'Doc 1', doc2_fr: 'Doc 2', prompt_fr: 'Donnez votre avis.', prompt_en: 'Give your opinion.' },
    ],
    provenance,
  };
  it('accepts tasks 1, 2, 3 in order', () => {
    expect(WritingSetSchema.safeParse(set).success).toBe(true);
  });
  it('rejects tasks out of order', () => {
    expect(WritingSetSchema.safeParse({ ...set, tasks: [set.tasks[1], set.tasks[0], set.tasks[2]] }).success).toBe(false);
  });
});

describe('SpeakingPromptSchema', () => {
  const roleplay = {
    role_fr: 'Vous êtes le propriétaire.',
    role_en: 'You are the owner.',
    facts: [
      { label: 'Loyer', value: '1 000 $' },
      { label: 'Charges', value: 'Comprises' },
      { label: 'Disponibilité', value: '1er juillet' },
    ],
    twists: [{ id: 'autre', fr: 'Un autre candidat.', en: 'Another candidate.' }],
  };
  const t2 = { id: 'eo-t', task: 2, prompt_fr: 'f', prompt_en: 'e', suggestedQuestions: ['a', 'b', 'c'], followUps: [], roleplay, provenance };

  it('accepts a complete task 2 role-play', () => {
    expect(SpeakingPromptSchema.safeParse(t2).success).toBe(true);
  });
  it('requires 3+ suggested questions for task 2', () => {
    expect(SpeakingPromptSchema.safeParse({ ...t2, suggestedQuestions: ['a', 'b'] }).success).toBe(false);
  });
  it('requires a role-play for task 2 and forbids it elsewhere', () => {
    expect(SpeakingPromptSchema.safeParse({ ...t2, roleplay: undefined }).success).toBe(false);
    expect(
      SpeakingPromptSchema.safeParse({ ...t2, task: 3, suggestedQuestions: [], followUps: ['a', 'b', 'c'] }).success,
    ).toBe(false);
  });
  it('requires 3+ follow-ups for tasks 1 and 3', () => {
    const t3 = { ...t2, task: 3, suggestedQuestions: [], roleplay: undefined, followUps: ['a', 'b'] };
    expect(SpeakingPromptSchema.safeParse(t3).success).toBe(false);
    expect(SpeakingPromptSchema.safeParse({ ...t3, followUps: ['a', 'b', 'c'] }).success).toBe(true);
  });
});
