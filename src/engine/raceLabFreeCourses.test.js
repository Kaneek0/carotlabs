
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { FREE_RACE_TRACKS, getFreeRaceEdition, getRaceLabEdition } from './raceLabFlow';
import { FREE_RACE_LAYOUTS, findUmalatorCourse, getUmalatorMap, raceMessage } from './umalatorRace';
import { createFreeRaceLabSetup, createRaceLabSetup } from './raceLabSetup';
import freeData from '../data/umalatorFreeCourses.json';
import originalData from '../data/umalatorGlobalRace.json';
import gameMaster from '../data/game_master.json';

describe('Free Global courses', () => {
  it('includes the complete selectable catalogue, with a pinned map for each layout', () => {
    expect(freeData.revision).toEqual(originalData.revision);
    expect(FREE_RACE_TRACKS).toHaveLength(14);
    expect(FREE_RACE_LAYOUTS).toHaveLength(118);
    expect(new Set(FREE_RACE_LAYOUTS.map((item) => item.id)).size).toBe(118);
    for (const { id, course } of FREE_RACE_LAYOUTS) {
      const edition = getFreeRaceEdition(id);
      expect(edition.meters).toBe(course.distance);
      expect(edition.surface).toBe(course.surface === 2 ? 'Dirt' : 'Turf');
      expect(['Sprint', 'Mile', 'Medium', 'Long']).toContain(edition.distance);
      expect(findUmalatorCourse(edition).id).toBe(id);
      expect(getUmalatorMap(id)).toMatchObject({ width: 960, height: 240 });
      expect(fs.existsSync('public/vendor/umalator/maps/' + id + '.svg')).toBe(true);
    }
    expect(getFreeRaceEdition('11203')).toBeNull();
    expect(findUmalatorCourse({ courseId: 'missing' })).toBeNull();
  });

  it('keeps the two Niigata layouts separate and handles straight and Dirt courses', () => {
    const inner = getFreeRaceEdition('10306');
    const outer = getFreeRaceEdition('10307');
    expect([inner.meters, outer.meters]).toEqual([2000, 2000]);
    expect(inner.label).toContain('inner');
    expect(outer.label).toContain('outer');
    expect(findUmalatorCourse(inner).course.corners).not.toEqual(findUmalatorCourse(outer).course.corners);
    expect(getFreeRaceEdition('10301')).toMatchObject({ track: 'Niigata', turn: 'Straight' });
    const dirt = getFreeRaceEdition('11102', { condition: 'Heavy', weather: 'Rainy', season: 'Summer' });
    expect(dirt).toMatchObject({ track: 'Ooi', surface: 'Dirt', meters: 1800 });
    const horses = gameMaster.umas.slice(0,2).map((uma) => ({
      uma, style: 'PaceChaser', stats: { speed: 1000, stamina: 1000, power: 1000, guts: 600, wisdom: 900 },
    }));
    expect(raceMessage(dirt, horses)).toMatchObject({
      data: { course: { surface: 2, distance: 1800 }, racedef: { groundCondition: 4, weather: 3, season: 2 } },
    });
  });

  it('preserves draft builds on a free track change and retains the CM handoff', () => {
    const origin = createRaceLabSetup({ revision: 0 }, { editionNumber: 23, style: 'PaceChaser', origin: true });
    const draftSlots = [{ umaId: 'uma_100101' }, { umaId: 'uma_100201' }];
    const goingFree = createFreeRaceLabSetup({ ...origin, draftSlots }, '10306', { weather: 'Rainy' });
    expect(goingFree).toMatchObject({
      courseId: '10306', draftSlots, origin: { editionNumber: 23, style: 'PaceChaser' },
    });
    expect(createFreeRaceLabSetup(goingFree, 10307).freeConditions.weather).toBe('Rainy');
    expect(findUmalatorCourse(getRaceLabEdition(origin.editionNumber)).id).toBe('10504');
    const back = createRaceLabSetup(goingFree, { editionNumber: 23 });
    expect(back.courseId).toBeUndefined();
    expect(back.origin).toEqual(origin.origin);
  });
});
