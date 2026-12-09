import {
  nextBestAction,
  placementLevel,
  practiceEstimate,
  skillEstimate,
  summarizeFeedback,
  SKILLS,
  type NextAction,
  type Skill,
  type SkillEstimate,
} from '@core/index';

import type { AppState } from './state';

/** Current NCLC estimate per skill from local data. Every number here is an estimate. */
export function estimates(state: AppState, now = new Date()): Record<Skill, SkillEstimate> {
  const result = {} as Record<Skill, SkillEstimate>;
  for (const skill of SKILLS) {
    if (skill === 'CE' || skill === 'CO') {
      const attempts = state.attempts
        .filter((a) => a.section === skill && a.mode !== 'mock')
        .map((a) => ({ targetNclc: a.targetNclc, correct: a.correct, at: a.at }));
      const last = attempts[attempts.length - 1];
      const placement = state.attempts.filter((a) => a.section === skill && a.mode === 'placement');
      result[skill] = skillEstimate({
        now,
        practice: last ? { nclc: practiceEstimate(attempts), at: last.at } : null,
        placement: placement.length ? { nclc: placementLevel(placement), at: placement[placement.length - 1]!.at } : null,
      });
    } else if (skill === 'EE') {
      const graded = state.writing.find((w) => w.feedback);
      result.EE = skillEstimate({
        now,
        feedback: graded?.feedback ? { nclc: summarizeFeedback('EE', graded.feedback).nclc, at: graded.createdAt } : null,
      });
    } else {
      const graded = state.speaking.find((s) => s.feedback);
      result.EO = skillEstimate({
        now,
        feedback: graded?.feedback ? { nclc: summarizeFeedback('EO', graded.feedback).nclc, at: graded.startedAt } : null,
      });
    }
  }
  return result;
}

export function nextAction(state: AppState): NextAction {
  const e = estimates(state);
  return nextBestAction({ CO: e.CO.nclc, CE: e.CE.nclc, EE: e.EE.nclc, EO: e.EO.nclc }, state.targetNclc);
}
