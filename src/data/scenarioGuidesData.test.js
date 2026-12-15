import { expect, it } from 'vitest';
import { SCENARIO_GUIDES_BY_ID, SCENARIO_GUIDE_ORDER } from './scenarioGuidesData';

it('provides a complete Global playbook with two credited game references for each scenario', () => {
  expect(SCENARIO_GUIDE_ORDER).toHaveLength(5);
  for (const id of SCENARIO_GUIDE_ORDER) {
    const guide = SCENARIO_GUIDES_BY_ID[id];
    expect(guide.id).toBe(id);
    expect(guide.timeline.map((step) => step.phase)).toEqual(['Junior', 'Classic', 'Senior', 'Final']);
    expect(guide.timeline.every((step) => step.goal && step.details.length >= 2)).toBe(true);
    expect(guide.mechanics.length).toBeGreaterThanOrEqual(3);
    expect(guide.commonMistakes.length).toBeGreaterThanOrEqual(3);
    expect(guide.deckAdvice).toHaveLength(2);
    expect(guide.images).toHaveLength(2);
    expect(guide.images.every((shot) => shot.alt && shot.note && new URL(shot.url).protocol === 'https:')).toBe(true);
    expect(guide.sources.some(({ url }) => new URL(url).hostname === 'gametora.com')).toBe(true);
  }
});

it('shows the documented Global base caps rather than older simulator defaults', () => {
  expect(SCENARIO_GUIDES_BY_ID.scenario_ura.baseCaps).toEqual({
    Speed: 1400, Stamina: 1400, Power: 1400, Guts: 1400, Wisdom: 1400,
  });
  expect(SCENARIO_GUIDES_BY_ID.scenario_grand_live.baseCaps).toEqual({
    Speed: 1600, Stamina: 1300, Power: 1300, Guts: 1500, Wisdom: 1300,
  });
});
