import { describe, expect, it } from 'vitest';
import master from './game_master.json';
import raceCatalog from './umalatorGlobalRace.json';
import { PISCES_BUILDS, PISCES_DEBUFFS } from './championsMeetingBuilds.js';
import { getPiscesInheritance } from './championsPiscesInheritance.js';

const variant = (id) => master.umas.find((uma) => uma.id === id);

describe('CM23 inheritance guidance', () => {
  it('covers all editorial runners and uses different, valid Global characters with inherited uniques', () => {
    for (const [style, builds] of Object.entries(PISCES_BUILDS)) for (const id of Object.keys(builds)) {
      const plan = getPiscesInheritance(style, id);
      expect(plan.pink).toMatch(/Medium S/);
      expect(plan.parents).toHaveLength(2);
      expect(new Set(plan.parents.map((p) => variant(p.umaId).name)).size).toBe(2);
      for (const parent of plan.parents) {
        expect(variant(parent.umaId).name).not.toBe(variant(id).name);
        expect(raceCatalog.skills[parent.skillId]?.[1]).toBeTruthy();
        expect(Number(parent.skillId)).toBeGreaterThanOrEqual(900000);
      }
    }
  });
  it('keeps separate plans for the same Uma in different roles and does not combine recovery triggers blindly', () => {
    expect(getPiscesInheritance('FrontRunner', 'uma_100201').blue).not.toBe(getPiscesInheritance('Runaway', 'uma_100201').blue);
    expect(getPiscesInheritance('PaceChaser', 'uma_100602').parents[0].umaId).toBe('uma_103201');
    expect(getPiscesInheritance('PaceChaser', 'uma_100602').note).toMatch(/Triple 7s/);
    for (const { umaId } of PISCES_DEBUFFS) {
      const plan = getPiscesInheritance('debuff', umaId);
      expect(plan.blue).toMatch(/^Wit/);
      expect(plan.white.length).toBeGreaterThan(0);
      expect(plan.parents).toHaveLength(0);
    }
  });
  it('gives an eighteen-star target and alternative to every build', () => {
    const roles = Object.entries(PISCES_BUILDS).map(([style, builds]) => [style, Object.keys(builds)]);
    roles.push(['debuff', PISCES_DEBUFFS.map(({ umaId }) => umaId)]);
    for (const [style, ids] of roles) for (const id of ids) {
      const { blueStars } = getPiscesInheritance(style, id);
      expect(blueStars.when).toBeTruthy();
      for (const mix of [blueStars.target, blueStars.alternate]) {
        expect(mix.reduce((total, [, stars]) => total + stars, 0)).toBe(18);
        expect(mix.every(([, stars]) => stars > 0 && stars % 3 === 0)).toBe(true);
        expect(new Set(mix.map(([stat]) => stat)).size).toBe(mix.length);
      }
    }
    expect(getPiscesInheritance('PaceChaser', 'uma_103201').blueStars).toMatchObject({
      target: [['Power', 12], ['Stamina', 6]],
      alternate: [['Power', 12], ['Speed', 6]],
    });
  });

  it('filters the same character even when its outfit differs in alternative picks', () => {
    expect(getPiscesInheritance('FrontRunner', 'uma_106801').parents.map((p) => p.umaId)).not.toContain('uma_106802');
  });
});
