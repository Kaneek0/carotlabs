import { describe, expect, it } from 'vitest';
import master from './game_master.json';
import { findUmalatorCourse } from '../engine/umalatorRace';
import { CM_EDITIONS, CM_PLANS, CM_STYLES, cmBucket, cmStatus, cmBuildContext, cmDistance, getCmRecommendations } from './championsMeetingEditions';

describe('Champions Meeting edition catalog', () => {
  const pisces = CM_EDITIONS.find((item) => item.number === 23);
  const aries = CM_EDITIONS.find((item) => item.number === 24);
  it('keeps 22 archived Global editions separate from Pisces and confirmed Aries, with 25 JP projections', () => {
    const time = Date.parse('2026-12-17T12:00:00Z');
    expect(new Set(CM_EDITIONS.map((item) => item.number)).size).toBe(49);
    expect(CM_EDITIONS.filter((item) => cmBucket(item, time) === 'history')).toHaveLength(22);
    expect(CM_EDITIONS.filter((item) => cmBucket(item, time) === 'upcoming')).toEqual([pisces, aries]);
    const projections = CM_EDITIONS.filter((item) => cmBucket(item, time) === 'projection');
    expect(projections).toHaveLength(25);
    expect(projections[0].number).toBe(25);
    expect(projections[0].name).toBe('MILE');
    expect(projections.every((item) => !item.start && !item.end)).toBe(true);
  });
  it('places Aries in current and upcoming and distinguishes official dates from the estimated end', () => {
    const upcoming = CM_EDITIONS.filter(edition => cmBucket(edition, Date.parse('2026-12-31T07:00:00Z')) === 'upcoming');
    expect(upcoming).toEqual([aries]);
    expect(aries).toMatchObject({ region: 'global', distance: 'Long', track: 'Kyoto', meters: 3200, surface: 'Turf',
      turn: 'Right', courseLayout: 'Outer', season: 'Spring', weather: 'Sunny', condition: 'Firm', timeOfDay: 'Afternoon',
      leagueSelection: '2027-01-04T22:00:00Z', start: '2027-01-07T22:00:00Z', estimatedEnd: '2027-01-13T21:59:00Z', scheduleComplete: false });
    expect(aries.end).toBeUndefined();
    expect(cmStatus(aries, Date.parse('2026-12-31T07:00:00Z'))).toBe('Confirmada no Global');
    expect(cmStatus(aries, Date.parse(aries.leagueSelection))).toBe('Seleção de liga aberta');
    expect(cmStatus(aries, Date.parse(aries.start))).toBe('Em disputa');
    expect(cmStatus(aries, Date.parse(aries.estimatedEnd))).toBe('Encerramento estimado');
    expect(findUmalatorCourse(aries)?.id).toBe('10811');
    expect(getCmRecommendations({ edition: aries, style: 'PaceChaser', umas: master.umas, ownedUmas: [] })).toEqual({ global: [], inventory: [], alternatives: [] });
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
