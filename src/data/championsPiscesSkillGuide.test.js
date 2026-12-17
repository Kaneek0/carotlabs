import { describe, expect, it } from 'vitest';
import { RACE_SKILLS } from '../engine/umalatorRace';
import { PISCES_DEBUFF_ALTERNATIVES, PISCES_DEBUFF_PRESETS, PISCES_DEBUFF_TARGETS, PISCES_TRACK_PASSIVES, PISCES_TRACK_SKILLS } from './championsPiscesSkillGuide';

describe('curadoria de skills da Pisces Cup', () => {
  it('prioriza três por estilo e oferece pelo menos cinco alternativas distintas', () => {
    expect(Object.keys(PISCES_TRACK_SKILLS)).toEqual(['FrontRunner', 'Runaway', 'PaceChaser', 'LateBloomer', 'EndRunner']);
    for (const { priority, alternatives } of Object.values(PISCES_TRACK_SKILLS)) {
      expect(priority).toHaveLength(3);
      expect(alternatives.length).toBeGreaterThanOrEqual(5);
      const ids = [...priority, ...alternatives].map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it('usa skills do catálogo Global com fonte, função e justificativa', () => {
    const all = [...PISCES_TRACK_PASSIVES, ...PISCES_DEBUFF_ALTERNATIVES, ...Object.values(PISCES_TRACK_SKILLS).flatMap(({ priority, alternatives }) => [...priority, ...alternatives])];
    for (const note of all) {
      expect(RACE_SKILLS.get(note.id)?.iconId).toBeTruthy();
      expect(note.role && note.source && note.why).toBeTruthy();
    }
    expect(PISCES_TRACK_PASSIVES).toHaveLength(6);
    expect(PISCES_DEBUFF_ALTERNATIVES).toHaveLength(4);
  });
});

it("keeps all target debuffs distinct and links white skills to their Gold family", () => {
  expect(PISCES_DEBUFF_TARGETS).toHaveLength(4);
  const ids = PISCES_DEBUFF_TARGETS.flatMap(({ skills }) => skills.map(({ id }) => id));
  expect(new Set(ids).size).toBe(12);
  for (const { skills } of PISCES_DEBUFF_TARGETS) {
    expect(skills.map(({ role }) => role)).toEqual(["Stamina · início", "Stamina · meio", "Velocidade · final"]);
    expect(skills.every(({ id }) => RACE_SKILLS.get(id)?.iconId)).toBe(true);
  }
  for (const { primaryIds, budget } of Object.values(PISCES_DEBUFF_PRESETS)) {
    expect(budget.map(({ id }) => RACE_SKILLS.get(id).group)).toEqual(primaryIds.map((id) => RACE_SKILLS.get(id).group));
  }
});
