import { describe, expect, it } from 'vitest';
import { RACE_SKILLS, searchRaceSkills, getUmalatorMap } from './umalatorRace';
import { CM_EDITIONS } from '../data/championsMeetingEditions';
import { findUmalatorCourse } from './umalatorRace';

describe('Umalator original course maps and Global skill catalog', () => {
  it('provides the same original source image for every supported Cup', () => {
    for (const edition of CM_EDITIONS) {
      const match = findUmalatorCourse(edition);
      if (!match) continue;
      expect(getUmalatorMap(match.id)).toMatchObject({ width: 960, height: 240 });
      expect(getUmalatorMap(match.id).url).toMatch(new RegExp('/' + match.id + '\\.svg$'));
    }
    expect(getUmalatorMap('invalid/track')).toBeNull();
  });
  it('imports verified skills, finds IDs and distinguishes inherited uniques', () => {
    expect(RACE_SKILLS.size).toBe(986);
    expect(searchRaceSkills('professor curvature', 'gold').map(({ id }) => id)).toEqual(['200331']);
    expect(searchRaceSkills('900061')).toMatchObject([{ name: 'Triumphant Pulse', kind: 'inherited' }]);
    expect(searchRaceSkills('Triumphant Pulse', 'unique').map(({ id }) => id)).toEqual(['100061']);
    expect(searchRaceSkills('Gluttonous Ruler', 'evolved')[0]?.id).toBe('100101111');
    expect(searchRaceSkills('sem correspondência')).toEqual([]);
  });
});
