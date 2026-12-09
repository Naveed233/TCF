/**
 * Bundled learning content, validated at import time. Broken content fails tests,
 * the validate-content script and the build, never silently at runtime.
 */
import ceJson from '../../../content/items/ce.json';
import coJson from '../../../content/items/co.json';
import promptsJson from '../../../content/speaking/prompts.json';
import examinersJson from '../../../content/speaking/examiners.json';
import phrasesJson from '../../../content/writing/phrases.json';
import setsJson from '../../../content/writing/sets.json';

import { ExaminerFileSchema, ItemFileSchema, PhraseFileSchema, SpeakingFileSchema, WritingFileSchema } from './schemas.ts';
import type { ExaminerProfile, McqItem, Phrase, SpeakingPrompt, WritingSet } from './schemas.ts';

export const WRITING_SETS: readonly WritingSet[] = WritingFileSchema.parse(setsJson).sets;
export const SPEAKING_PROMPTS: readonly SpeakingPrompt[] = SpeakingFileSchema.parse(promptsJson).prompts;
export const EXAMINER_PROFILES: readonly ExaminerProfile[] = ExaminerFileSchema.parse(examinersJson).profiles;
export const PHRASES: readonly Phrase[] = PhraseFileSchema.parse(phrasesJson).phrases;
export const CE_ITEMS: readonly McqItem[] = ItemFileSchema.parse(ceJson).items;
export const CO_ITEMS: readonly McqItem[] = ItemFileSchema.parse(coJson).items;

/** Practice levels shown to learners, each covering one or more item NCLC tags. */
export const PRACTICE_LEVELS = [
  { id: 'starter', label: 'Starter (A1)', nclc: [3] },
  { id: '4', label: 'NCLC 4', nclc: [4] },
  { id: '5-6', label: 'NCLC 5–6', nclc: [5, 6] },
  { id: '7-8', label: 'NCLC 7–8', nclc: [7, 8] },
  { id: '9-10', label: 'NCLC 9–10', nclc: [9, 10] },
] as const;

export type PracticeLevelId = (typeof PRACTICE_LEVELS)[number]['id'];

export function itemsFor(section: 'CE' | 'CO', levelId: string): McqItem[] {
  const level = PRACTICE_LEVELS.find((l) => l.id === levelId);
  if (!level) return [];
  const pool = section === 'CE' ? CE_ITEMS : CO_ITEMS;
  return pool.filter((i) => (level.nclc as readonly number[]).includes(i.targetNclc));
}

export function mcqItem(id: string): McqItem | undefined {
  return CE_ITEMS.find((i) => i.id === id) ?? CO_ITEMS.find((i) => i.id === id);
}

export function writingSet(id: string): WritingSet | undefined {
  return WRITING_SETS.find((s) => s.id === id);
}

export function speakingPrompt(id: string): SpeakingPrompt | undefined {
  return SPEAKING_PROMPTS.find((p) => p.id === id);
}

export function examinerProfile(id: string): ExaminerProfile | undefined {
  return EXAMINER_PROFILES.find((p) => p.id === id);
}

/** Cross-file checks a single schema can't do. Empty list = valid. */
export function contentProblems(): string[] {
  const problems: string[] = [];
  const ids = [
    ...WRITING_SETS.map((s) => s.id),
    ...SPEAKING_PROMPTS.map((p) => p.id),
    ...PHRASES.map((p) => p.id),
    ...EXAMINER_PROFILES.map((p) => p.id),
    ...CE_ITEMS.map((i) => i.id),
    ...CO_ITEMS.map((i) => i.id),
  ];
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) problems.push(`duplicate id: ${id}`);
    seen.add(id);
  }
  for (const p of SPEAKING_PROMPTS) {
    const twistIds = (p.roleplay?.twists ?? []).map((t) => t.id);
    if (new Set(twistIds).size !== twistIds.length) problems.push(`${p.id}: duplicate twist ids`);
  }
  for (const section of ['CE', 'CO'] as const) {
    for (const level of PRACTICE_LEVELS) {
      if (itemsFor(section, level.id).length === 0) problems.push(`no ${section} items for level ${level.id}`);
    }
    const positions = new Set((section === 'CE' ? CE_ITEMS : CO_ITEMS).map((i) => i.answerIndex));
    if (positions.size < 4) problems.push(`${section}: correct answers do not use all four positions`);
  }
  for (const item of [...CE_ITEMS, ...CO_ITEMS]) {
    if (item.section === 'CE' && !item.id.startsWith('ce-')) problems.push(`${item.id}: wrong section file`);
    if (item.section === 'CO' && !item.id.startsWith('co-')) problems.push(`${item.id}: wrong section file`);
  }
  for (const task of [1, 2, 3] as const) {
    if (!SPEAKING_PROMPTS.some((p) => p.task === task)) problems.push(`no speaking prompts for task ${task}`);
  }
  return problems;
}
