import { beforeAll, describe, expect, it } from 'vitest';
import gameMaster from '../../data/game_master.json';
import supportEvents from '../../data/support_events_data.json';
import { loadSkillMetaData, lookupSkillMeta } from '../skills/classify';
import { buildGametoraSkillGuide } from '../skills/gametoraGuide';

beforeAll(() => loadSkillMetaData());

const labels = (skill, fallback) =>
  buildGametoraSkillGuide(skill, fallback).effectsList.map(({ label }) => label);

describe('GameTora guide displays in-game units for skill effects', () => {
  it('shows +40 Stamina for Hakodate Racecourse and preserves negative passives', () => {
    expect(labels('Hakodate Racecourse ○')).toEqual(['Stamina +40']);
    expect(labels('Hakodate Racecourse ×')).toEqual(['Stamina -40']);
  });

  it('shows all three Lucky Seven attributes and its starting bracket and lottery', () => {
    const g = buildGametoraSkillGuide('Lucky Seven');
    expect(g.effectsList.map(({ label }) => label)).toEqual(['Speed +40', 'Stamina +40', 'Power +40']);
    expect(g.conditionSummary).toContain('Bloco de largada 7');
    expect(g.conditionSummary).toContain('Sorteio de 50%');
    expect(g.whatItIsFor).not.toContain('100%');
    expect(labels('Super Lucky Seven')).toEqual(['Speed +60', 'Stamina +60', 'Power +60']);
  });

  it('decodes Guts and Wit with the same scale without changing HP recovery', () => {
    expect(labels('__unmapped__', {
      effects: [{ type: 4, value: 400000 }, { type: 5, value: 600000 }],
    })).toEqual(['Guts +40', 'Wit +60']);
    expect(labels('Triple 7s')).toEqual(['Recuperação +1,5% HP']);
  });
  it('normalizes every stat effect offered by a card in the Global catalog', () => {
    const stats = [null, 'Speed', 'Stamina', 'Power', 'Guts', 'Wit'];
    let inspected = 0;
    for (const card of gameMaster.supportCards) {
      const golds = supportEvents[card.rawId]?.goldSkillInfo?.goldSkills || [];
      const skillNames = new Set([...(card.hints || []), ...golds]);
      for (const name of skillNames) {
        const fixedPoint = (lookupSkillMeta(name)?.effects || []).filter(({ type }) => stats[type]);
        if (fixedPoint.length === 0) continue;
        inspected++;
        const displayed = labels(name);
        for (const { type, value } of fixedPoint) {
          const sign = value < 0 ? '-' : '+';
          expect(displayed).toContain(stats[type] + ' ' + sign + Math.abs(value / 10000));
        }
      }
    }
    expect(inspected).toBeGreaterThan(190);
  });
});
