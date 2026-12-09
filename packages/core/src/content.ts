/**
 * Bundled learning content, validated at import time. Broken content fails tests,
 * the validate-content script and the build, never silently at runtime.
 */
import promptsJson from '../../../content/speaking/prompts.json';
import examinersJson from '../../../content/speaking/examiners.json';
import phrasesJson from '../../../content/writing/phrases.json';
import setsJson from '../../../content/writing/sets.json';

import { ExaminerFileSchema, PhraseFileSchema, SpeakingFileSchema, WritingFileSchema } from './schemas.ts';
import type { ExaminerProfile, Phrase, SpeakingPrompt, WritingSet } from './schemas.ts';

export const WRITING_SETS: readonly WritingSet[] = WritingFileSchema.parse(setsJson).sets;
export const SPEAKING_PROMPTS: readonly SpeakingPrompt[] = SpeakingFileSchema.parse(promptsJson).prompts;
export const EXAMINER_PROFILES: readonly ExaminerProfile[] = ExaminerFileSchema.parse(examinersJson).profiles;
export const PHRASES: readonly Phrase[] = PhraseFileSchema.parse(phrasesJson).phrases;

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
  for (const task of [1, 2, 3] as const) {
    if (!SPEAKING_PROMPTS.some((p) => p.task === task)) problems.push(`no speaking prompts for task ${task}`);
  }
  return problems;
}
