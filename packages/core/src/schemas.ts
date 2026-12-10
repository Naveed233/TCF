import { z } from 'zod';

import { CEFR_LEVELS, CEFR_TO_NCLC, ITEM_NCLC_MAX, ITEM_NCLC_MIN } from './types.ts';

/** Licences we may ship. Anything else fails validation (see CLAUDE.md). */
export const LICENSE_ALLOWLIST = [
  'original',
  'CC0',
  'PD',
  'CC-BY',
  'CC-BY-SA',
  'Licence-Ouverte-2.0',
  'OGL-Canada-2.0',
] as const;

export const ProvenanceSchema = z
  .object({
    source: z.enum(['ai-drafted', 'human-written', 'adapted']),
    model: z.string().nullable(),
    createdAt: z.iso.date(),
    license: z.enum(LICENSE_ALLOWLIST),
    attribution: z.string().nullable(),
    status: z.enum(['draft', 'reviewed', 'published']),
    reviewedBy: z.string().nullable(),
    reviewedAt: z.iso.date().nullable(),
  })
  .superRefine((p, ctx) => {
    if (p.status !== 'draft' && (!p.reviewedBy || !p.reviewedAt)) {
      ctx.addIssue({ code: 'custom', message: 'reviewed/published content needs reviewedBy and reviewedAt' });
    }
    if (p.license !== 'original' && !p.attribution) {
      ctx.addIssue({ code: 'custom', message: `licence ${p.license} needs an attribution` });
    }
    if (p.source === 'ai-drafted' && !p.model) {
      ctx.addIssue({ code: 'custom', message: 'ai-drafted content must name the model' });
    }
  });

export type Provenance = z.infer<typeof ProvenanceSchema>;

const GlossEntry = z.object({ term: z.string().min(1), meaning: z.string().min(1) });

/** One speaker turn of a listening script, for multi-voice audio. */
const ScriptLine = z.object({ voice: z.enum(['female', 'male']), text: z.string().min(1) });

const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

export const McqItemSchema = z
  .object({
    id: z.string().regex(/^(ce|co)-[a-z0-9-]+$/),
    section: z.enum(['CE', 'CO']),
    cefr: z.enum(CEFR_LEVELS),
    targetNclc: z.number().int().min(ITEM_NCLC_MIN).max(ITEM_NCLC_MAX),
    topic: z.string().min(1),
    passage: z.string().min(1).optional(),
    script: z.string().min(1).optional(),
    /** Speaker turns; joined with spaces they must equal the script exactly. */
    lines: z.array(ScriptLine).min(1).optional(),
    question: z.string().min(1),
    options: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1), z.string().min(1)]),
    answerIndex: z.number().int().min(0).max(3),
    explanation: z.string().min(20),
    glossary: z.array(GlossEntry),
    provenance: ProvenanceSchema,
  })
  .superRefine((item, ctx) => {
    if (item.section === 'CE' && !item.passage) ctx.addIssue({ code: 'custom', message: 'CE item needs a passage' });
    if (item.section === 'CO' && !item.script) ctx.addIssue({ code: 'custom', message: 'CO item needs a script' });
    if (item.section === 'CE' && item.script) ctx.addIssue({ code: 'custom', message: 'CE item must not have a script' });
    if (item.section === 'CO' && !item.lines) ctx.addIssue({ code: 'custom', message: 'CO item needs speaker lines' });
    if (item.section === 'CE' && item.lines) ctx.addIssue({ code: 'custom', message: 'CE item must not have speaker lines' });
    if (item.script && item.lines && squash(item.lines.map((l) => l.text).join(' ')) !== squash(item.script)) {
      ctx.addIssue({ code: 'custom', message: 'speaker lines must match the script word for word' });
    }
    if (item.section === 'CO' && item.passage) ctx.addIssue({ code: 'custom', message: 'CO item must not have a passage' });
    if (!item.id.startsWith(item.section.toLowerCase() + '-')) {
      ctx.addIssue({ code: 'custom', message: 'id prefix must match section' });
    }
    const normalized = item.options.map((o) => o.trim().toLowerCase());
    if (new Set(normalized).size !== normalized.length) {
      ctx.addIssue({ code: 'custom', message: 'options must be distinct' });
    }
    if (!CEFR_TO_NCLC[item.cefr].includes(item.targetNclc)) {
      ctx.addIssue({ code: 'custom', message: `targetNclc ${item.targetNclc} does not fit ${item.cefr}` });
    }
  });

export type McqItem = z.infer<typeof McqItemSchema>;

export const WritingTaskSchema = z.discriminatedUnion('task', [
  z.object({ task: z.literal(1), prompt_fr: z.string().min(1), prompt_en: z.string().min(1) }),
  z.object({ task: z.literal(2), prompt_fr: z.string().min(1), prompt_en: z.string().min(1) }),
  z.object({
    task: z.literal(3),
    title_fr: z.string().min(1),
    doc1_fr: z.string().min(1),
    doc2_fr: z.string().min(1),
    prompt_fr: z.string().min(1),
    prompt_en: z.string().min(1),
  }),
]);

export const WritingSetSchema = z
  .object({
    id: z.string().regex(/^ee-[a-z0-9-]+$/),
    theme: z.string().min(1),
    tasks: z.array(WritingTaskSchema).length(3),
    provenance: ProvenanceSchema,
  })
  .superRefine((set, ctx) => {
    set.tasks.forEach((t, i) => {
      if (t.task !== i + 1) ctx.addIssue({ code: 'custom', message: `task ${i + 1} out of order` });
    });
  });

export type WritingSet = z.infer<typeof WritingSetSchema>;
export type WritingTask = z.infer<typeof WritingTaskSchema>;

export const RoleplaySchema = z.object({
  role_fr: z.string().min(1),
  role_en: z.string().min(1),
  facts: z.array(z.object({ label: z.string().min(1), value: z.string().min(1) })).min(3),
  twists: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), fr: z.string().min(1), en: z.string().min(1) })),
});

export const SpeakingPromptSchema = z
  .object({
    id: z.string().regex(/^eo-[a-z0-9-]+$/),
    task: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    prompt_fr: z.string().min(1),
    prompt_en: z.string().min(1),
    suggestedQuestions: z.array(z.string()),
    followUps: z.array(z.string()),
    roleplay: RoleplaySchema.optional(),
    provenance: ProvenanceSchema,
  })
  .superRefine((p, ctx) => {
    if (p.task === 2 && p.suggestedQuestions.length < 3) {
      ctx.addIssue({ code: 'custom', message: 'task 2 prompts need at least 3 suggested questions' });
    }
    if (p.task === 2 && !p.roleplay) {
      ctx.addIssue({ code: 'custom', message: 'task 2 prompts need a roleplay (examiner role, facts, twists)' });
    }
    if (p.task !== 2 && p.roleplay) {
      ctx.addIssue({ code: 'custom', message: 'only task 2 prompts have a roleplay' });
    }
    if (p.task !== 2 && p.followUps.length < 3) {
      ctx.addIssue({ code: 'custom', message: 'task 1 and 3 prompts need at least 3 follow-ups' });
    }
  });

export type SpeakingPrompt = z.infer<typeof SpeakingPromptSchema>;
export type Roleplay = z.infer<typeof RoleplaySchema>;

export const ExaminerProfileSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  description: z.string().min(1),
  mode: z.enum(['exam', 'pressure']),
  tone: z.string().min(1),
  replyMaxWords: z.number().int().min(5).max(80),
  followUpStyle: z.string().min(1),
  interruptAfterWords: z.number().int().min(30).nullable(),
  challengeLevel: z.number().int().min(1).max(3),
});

export type ExaminerProfile = z.infer<typeof ExaminerProfileSchema>;

export const PHRASE_CATEGORIES = [
  'opening',
  'sequence',
  'cause',
  'consequence',
  'contrast',
  'opinion',
  'example',
  'closing',
  'asking',
  'reacting',
] as const;

export const PhraseSchema = z.object({
  id: z.string().regex(/^ph-[a-z0-9-]+$/),
  category: z.enum(PHRASE_CATEGORIES),
  fr: z.string().min(1),
  en: z.string().min(1),
  nclc: z.number().int().min(4).max(10),
  skills: z.array(z.enum(['EE', 'EO'])).min(1),
});

export type Phrase = z.infer<typeof PhraseSchema>;

export const ItemFileSchema = z.object({ items: z.array(McqItemSchema) });
export const WritingFileSchema = z.object({ sets: z.array(WritingSetSchema) });
export const SpeakingFileSchema = z.object({ prompts: z.array(SpeakingPromptSchema) });
export const PhraseFileSchema = z.object({ provenance: ProvenanceSchema, phrases: z.array(PhraseSchema) });
export const ExaminerFileSchema = z.object({ provenance: ProvenanceSchema, profiles: z.array(ExaminerProfileSchema).min(1) });
