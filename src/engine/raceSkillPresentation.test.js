import { expect, it } from 'vitest';
import { raceSkillTone, matchesRaceSkillFilter, withRaceSkill } from './raceSkillPresentation';
import { RACE_SKILLS } from './umalatorRace';
it('uses verified game-icon families without confusing a skill effect and its rarity', () => {
  for (const [id, tone, effect] of [
    ['201112','gray',null], ['200331','gold',null], ['100101111','evolved','recovery'],
    ['201352','recovery','recovery'], ['200012','passive','passive'], ['200351','gold','recovery'],
  ]) {
    const skill = RACE_SKILLS.get(id);
    expect(skill.iconId).toMatch(/^\d+$/);
    expect(skill.effect).toBe(effect);
    expect(raceSkillTone(skill)).toBe(tone);
    expect(matchesRaceSkillFilter(skill,tone)).toBe(true);
    if (effect) expect(matchesRaceSkillFilter(skill,effect)).toBe(true);
  }
});
it('replaces only the earlier member of the same family', () => {
  expect(withRaceSkill(['200352','200012'],RACE_SKILLS.get('200351'),RACE_SKILLS)).toEqual(['200012','200351']);
});
