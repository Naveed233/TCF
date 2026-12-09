import { PROGRAMS } from './reference.ts';
import { SKILLS, type Skill, type SkillLevels } from './types.ts';

export type ProgramCheck = {
  id: string;
  name: string;
  description: string;
  url: string;
  met: boolean;
  gaps: { skill: Skill; need: number; have: number | null }[];
};

export function checkPrograms(levels: SkillLevels): ProgramCheck[] {
  return PROGRAMS.programs.map((p) => {
    const gaps: ProgramCheck['gaps'] = [];
    for (const skill of SKILLS) {
      const need = p.minimum[skill];
      if (need === undefined) continue;
      const have = levels[skill] ?? null;
      if (have === null || have < need) gaps.push({ skill, need, have });
    }
    return { id: p.id, name: p.name, description: p.description, url: p.url, met: gaps.length === 0, gaps };
  });
}
