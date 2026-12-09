export const SKILLS = ['CO', 'CE', 'EE', 'EO'] as const;
export type Skill = (typeof SKILLS)[number];

export const SKILL_INFO: Record<Skill, { fr: string; en: string; short: string }> = {
  CO: { fr: 'Compréhension orale', en: 'Listening', short: 'Listening' },
  CE: { fr: 'Compréhension écrite', en: 'Reading', short: 'Reading' },
  EE: { fr: 'Expression écrite', en: 'Writing', short: 'Writing' },
  EO: { fr: 'Expression orale', en: 'Speaking', short: 'Speaking' },
};

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type Cefr = (typeof CEFR_LEVELS)[number];

/** NCLC levels an item can target. 3 = below the IRCC table (A1 starter content). */
export const ITEM_NCLC_MIN = 3;
export const ITEM_NCLC_MAX = 10;

/**
 * Which NCLC levels each CEFR level covers for our item tags.
 * Approximate: used to place items in mock positions, not to report scores.
 */
export const CEFR_TO_NCLC: Record<Cefr, readonly number[]> = {
  A1: [3],
  A2: [4],
  B1: [5, 6],
  B2: [7, 8],
  C1: [9],
  C2: [10],
};

export type SkillLevels = Partial<Record<Skill, number | null>>;
