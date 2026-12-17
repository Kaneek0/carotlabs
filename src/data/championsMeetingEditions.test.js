import { describe, expect, it } from 'vitest';
import master from './game_master.json';
import { CM_EDITIONS, CM_PLANS, CM_STYLES, cmBucket, cmStatus, cmBuildContext, cmDistance, getCmRecommendations } from './championsMeetingEditions';

describe('Champions Meeting edition catalog', () => {
  const pisces = CM_EDITIONS.find((item) => item.number === 23);
  it('keeps 22 archived Global editions separate from the confirmed Global Pisces and 26 JP projections', () => {
    const time = Date.parse('2026-12-17T12:00:00Z');
    expect(new Set(CM_EDITIONS.map((item) => item.number)).size).toBe(49);
    expect(CM_EDITIONS.filter((item) => cmBucket(item, time) === 'history')).toHaveLength(22);
    expect(CM_EDITIONS.filter((item) => cmBucket(item, time) === 'upcoming')).toEqual([pisces]);
    const projections = CM_EDITIONS.filter((item) => cmBucket(item, time) === 'projection');
    expect(projections).toHaveLength(26);
    expect(projections.every((item) => !item.start && !item.end)).toBe(true);
  });
  it('uses confirmed round boundaries and preserves track and conditions in the handoff', () => {
    expect(cmStatus(pisces, Date.parse('2026-12-17T12:00:00Z'))).toBe('Seleção de liga aberta');
    expect(cmStatus(pisces, Date.parse(pisces.start))).toBe('Em disputa');
    expect(cmStatus(pisces, Date.parse(pisces.end))).toBe('Encerrada');
    expect(cmBuildContext(pisces, 'PaceChaser')).toMatchObject({
      distance: 'Medium', surface: 'Turf', style: 'PaceChaser', scenarioId: 'scenario_grandmasters',
      cmRace: { track: 'Nakayama', meters: 2000, condition: 'Firm', projected: false },
    });
    expect(cmDistance(1400)).toBe('Sprint');
    expect(cmDistance(1800)).toBe('Mile');
    expect(cmDistance(2400)).toBe('Medium');
    expect(cmDistance(2500)).toBe('Long');
    expect(cmBuildContext(CM_EDITIONS[25], 'FrontRunner')).toMatchObject({
      distance: 'Mile', surface: 'Dirt', cmRace: { track: 'Funabashi', projected: true },
    });
  });
  it('matches outfits by exact catalog ID and does not invent historical rankings', () => {
    for (const [style] of CM_STYLES) expect(getCmRecommendations({ edition: pisces, style, umas: master.umas, ownedUmas: [] }).global).toHaveLength(CM_PLANS[23].byStyle[style].picks.length);
    const args = { edition: pisces, style: 'PaceChaser', umas: master.umas, ownedUmas: [{ umaId: 'uma_100601' }] };
    const { global, inventory } = getCmRecommendations(args);
    expect(global[0].uma.title).toBe('Ashen Miracle');
    expect(global[0].owned).toBe(false);
    expect(inventory.map((pick) => pick.umaId)).toEqual(['uma_100601']);
    expect(getCmRecommendations({ ...args, edition: CM_EDITIONS[10] })).toEqual({ global: [], inventory: [], alternatives: [] });
  });
});
