import coItemsJson from './synced/co-items.json' with { type: 'json' };
import examinersJson from './synced/examiners.json' with { type: 'json' };
import rubricJson from './synced/rubric.json' with { type: 'json' };
import promptsJson from './synced/speaking-prompts.json' with { type: 'json' };
import taskSpecsJson from './synced/task-specs.json' with { type: 'json' };
import setsJson from './synced/writing-sets.json' with { type: 'json' };

// The app validates these files with full Zod schemas (packages/core); here we only
// need typed access to the fields the prompts use.
export type Criterion = { id: string; name: string; descriptors: string[] };
export type Band = { band: number; label: string; nclc: number; score: [number, number] };
export type WritingTask =
  | { task: 1 | 2; prompt_fr: string; prompt_en: string }
  | { task: 3; title_fr: string; doc1_fr: string; doc2_fr: string; prompt_fr: string; prompt_en: string };
export type WritingSet = { id: string; theme: string; tasks: WritingTask[] };
export type Roleplay = {
  role_fr: string;
  role_en: string;
  facts: { label: string; value: string }[];
  twists: { id: string; fr: string; en: string }[];
};
export type SpeakingPrompt = {
  id: string;
  task: 1 | 2 | 3;
  prompt_fr: string;
  prompt_en: string;
  suggestedQuestions: string[];
  followUps: string[];
  roleplay?: Roleplay;
};
export type ExaminerProfile = {
  id: string;
  name: string;
  tone: string;
  replyMaxWords: number;
  followUpStyle: string;
  interruptAfterWords: number | null;
  challengeLevel: number;
};

export const RUBRIC = rubricJson as unknown as {
  bands: Band[];
  skills: { EE: Criterion[]; EO: Criterion[] };
};
export const TASK_SPECS = taskSpecsJson as unknown as {
  writing: { tasks: { task: number; label: string; words: [number, number] }[] };
  speaking: { tasks: { task: number; label: string; prepSeconds: number; talkSeconds: number }[] };
};
export const WRITING_SETS = (setsJson as unknown as { sets: WritingSet[] }).sets;
export const SPEAKING_PROMPTS = (promptsJson as unknown as { prompts: SpeakingPrompt[] }).prompts;
export const EXAMINERS = (examinersJson as unknown as { profiles: ExaminerProfile[] }).profiles;

export type ScriptLine = { voice: 'female' | 'male'; text: string };
export type ListeningItem = { id: string; script: string; lines: ScriptLine[] };
export const CO_ITEMS = (coItemsJson as unknown as { items: ListeningItem[] }).items;
