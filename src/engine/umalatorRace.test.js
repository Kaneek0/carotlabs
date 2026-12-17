import { describe, expect, it } from 'vitest';
import { CM_EDITIONS } from '../data/championsMeetingEditions';
import master from '../data/game_master.json';
import { findUmalatorCourse, raceMessage, readRace, raceFrame, getUmalatorUnique } from './umalatorRace';

describe('Champions Meeting Umalator adapter', () => {
  const pisces = CM_EDITIONS.find((e) => e.number === 23);
  it('maps the exact inner Nakayama course and declines absent courses', () => {
    expect(findUmalatorCourse(pisces)).toMatchObject({ id: '10504', course: { distance: 2000, surface: 1, turn: 1, course: 2 } });
    expect(findUmalatorCourse(CM_EDITIONS.find((e) => e.track === 'Longchamp'))).toBeNull();
    expect(findUmalatorCourse({ ...pisces, turn: 'Left' })).toBeNull();
  });
  it('keeps unique variants, ground, strategy and skill groups intact', () => {
    const oguri = master.umas.find((u) => u.id === 'uma_100602');
    const nice = master.umas.find((u) => u.id === 'uma_106001');
    expect(getUmalatorUnique(oguri)).toEqual({ id: '110061', name: 'Festive Miracle' });
    const stats = { speed: 1450, stamina: 900, power: 1200, guts: 650, wisdom: 1000 };
    const data = raceMessage(pisces, [
      { uma: oguri, style: 'PaceChaser', stats, skillIds: ['201571'] },
      { uma: nice, style: 'LateBloomer', stats, skillIds: ['201161', '201441'], aptitudes: { distance: 'S' } },
    ]).data;
    expect(data.racedef).toMatchObject({ groundCondition: 1, weather: 1, season: 1 });
    expect(data.uma1).toMatchObject({ strategy: 'Senkou', outfitId: '100602' });
    expect([...data.uma1.skills.values()]).toEqual(['110061', '201571']);
    expect(data.uma2).toMatchObject({ strategy: 'Sasi', distanceAptitude: 'S' });
    expect([...data.uma2.skills.values()]).toContain('201161');
  });
  it('interpolates finish times and holds positions at the finish line', () => {
    const result = readRace({ runData: { minrun: {
      t: [[1,2],[1,2,3]], p: [[45,105],[30,70,110]], v: [[45,60],[30,40,40]], hp: [[80,60],[78,63,41]],
    } } }, 100);
    expect(result.runners[0].finish).toBeCloseTo(1.9167, 3);
    expect(result.duration).toBe(2.75);
    expect(raceFrame(result.runners[1], 100, 1.5).meters).toBe(50);
    expect(raceFrame(result.runners[0], 100, 2.75).meters).toBe(100);
  });
});
