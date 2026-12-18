import { beforeAll, describe, expect, it } from 'vitest';
import { loadSkillMetaData } from './classify';
import { buildSkillComparisonEntry, changeSkillComparisonSlot, createSkillComparisonSlots } from './skillGroupComparison';

beforeAll(() => loadSkillMetaData());

describe('Six-skill comparison', () => {
  it('has exactly six removable slots and never adds duplicates', () => {
    const list = createSkillComparisonSlots(['Hydrate', 'Hydrate', 'Lucky Seven']);
    expect(list).toEqual(['Hydrate', 'Lucky Seven', null, null, null, null]);
    expect(changeSkillComparisonSlot(list, 3, 'Hydrate')).toBe(list);
    expect(changeSkillComparisonSlot(list, 6, 'Other')).toBe(list);
    expect(changeSkillComparisonSlot(list, 0, null)[0]).toBeNull();
    expect(createSkillComparisonSlots(['1', '2', '3', '4', '5', '6', '7'])).toHaveLength(6);
  });

  it('shows metadata for incompatible skills without treating the fallback score as a recommendation', () => {
    const skill = { skillName: 'Late Surger Corners ○', cards: [] };
    expect(buildSkillComparisonEntry(skill, 'Medium', 'LateBloomer').compatible).toBe(true);
    const incompatible = buildSkillComparisonEntry(skill, 'Medium', 'FrontRunner');
    expect(incompatible.compatible).toBe(false);
    expect(incompatible.guide.effectsList[0].label).toBe('Velocidade +0,15 m/s');
  });

  it('preserves numeric units and avoids guessing unrecognized conditions', () => {
    const lucky = buildSkillComparisonEntry({ skillName: 'Lucky Seven' }, 'ALL', 'ALL');
    expect(lucky.guide.costLabel).toBe('110 SP');
    expect(lucky.condition).toContain('Bloco de largada 7');
    expect(lucky.condition).toContain('Sorteio de 50%');
    expect(lucky.guide.effectsList.map(({ label }) => label)).toContain('Stamina +40');
    const hakodate = buildSkillComparisonEntry({ skillName: 'Hakodate Racecourse ○' }, 'ALL', 'ALL');
    expect(hakodate.condition).toBe('No hipódromo de Hakodate');
    expect(hakodate.conditionCode).toBe('track_id==10002');
    expect(buildSkillComparisonEntry({ skillName: 'Hydrate' }, 'ALL', 'ALL').guide.effectsList[0].label)
      .toBe('Recuperação +1,5% HP');
  });
});
