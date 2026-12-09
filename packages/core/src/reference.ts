import { z } from 'zod';

import formatJson from '../../../content/reference/tcf-canada-format.json';
import nclcJson from '../../../content/reference/nclc-tcf-canada.json';
import programsJson from '../../../content/reference/programs.json';
import rubricJson from '../../../content/reference/rubric.json';
import taskSpecsJson from '../../../content/reference/task-specs.json';
import weightsJson from '../../../content/reference/tcf-question-weights.json';

const Status = z.enum(['verified', 'secondary']);
const Range = z.tuple([z.number().int(), z.number().int()]).refine(([lo, hi]) => lo <= hi, 'range low > high');

const Meta = {
  id: z.string(),
  title: z.string(),
  source_url: z.url(),
  retrieved_at: z.iso.date(),
  effective_from: z.iso.date().nullable(),
  effective_to: z.iso.date().nullable(),
  notes: z.string().optional(),
};

const SkillKey = z.enum(['CO', 'CE', 'EE', 'EO']);

export const NclcTableSchema = z.object({
  ...Meta,
  secondary_sources: z.array(z.string()),
  bands: z
    .array(
      z.object({ nclc: z.number().int().min(1).max(12), CO: Range, CE: Range, EE: Range, EO: Range, status: Status }),
    )
    .min(1),
});

export const FormatSchema = z.object({
  ...Meta,
  status: Status,
  resultValidityYears: z.number(),
  sections: z.array(
    z.object({
      skill: SkillKey,
      name: z.string(),
      kind: z.enum(['mcq', 'tasks']),
      questions: z.number().int().optional(),
      tasks: z.number().int().optional(),
      minutes: z.number().positive(),
      scoreMin: z.number().int(),
      scoreMax: z.number().int(),
    }),
  ),
});

export const WeightsSchema = z.object({
  ...Meta,
  status: Status,
  groups: z.array(
    z.object({ from: z.number().int(), to: z.number().int(), cefr: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']), points: z.number().int().positive() }),
  ),
});

export const TaskSpecsSchema = z.object({
  ...Meta,
  status: Status,
  writing: z.object({
    totalMinutes: z.number(),
    reviewMinutes: z.number(),
    tasks: z.array(
      z.object({ task: z.number().int(), label: z.string(), words: Range, suggestedMinutes: Range }),
    ),
  }),
  speaking: z.object({
    totalMinutes: z.number(),
    tasks: z.array(
      z.object({ task: z.number().int(), label: z.string(), prepSeconds: z.number().int(), talkSeconds: z.number().int() }),
    ),
  }),
});

export const ProgramsSchema = z.object({
  ...Meta,
  status: Status,
  programs: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string(),
      minimum: z.partialRecord(SkillKey, z.number().int()),
      url: z.url(),
    }),
  ),
});

const Criterion = z.object({ id: z.string(), name: z.string(), descriptors: z.array(z.string()).length(5) });

export const RubricSchema = z.object({
  ...Meta,
  status: Status,
  license: z.string(),
  attribution: z.string(),
  bands: z
    .array(z.object({ band: z.number().int().min(1).max(5), label: z.string(), nclc: z.number().int(), score: Range }))
    .length(5),
  skills: z.object({ EE: z.array(Criterion).length(4), EO: z.array(Criterion).length(4) }),
});

/** Parsed at import time so a broken reference file fails fast in tests and builds. */
export const NCLC_TABLE = NclcTableSchema.parse(nclcJson);
export const TEST_FORMAT = FormatSchema.parse(formatJson);
export const QUESTION_WEIGHTS = WeightsSchema.parse(weightsJson);
export const TASK_SPECS = TaskSpecsSchema.parse(taskSpecsJson);
export const PROGRAMS = ProgramsSchema.parse(programsJson);
export const RUBRIC = RubricSchema.parse(rubricJson);
