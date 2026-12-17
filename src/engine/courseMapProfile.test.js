import { describe, it, expect } from 'vitest';
import { buildCourseProfile, inspectCourse, getRacePhases, getRacePhase } from './courseMapProfile';
import { findUmalatorCourse } from './umalatorRace';
import { CM_EDITIONS } from '../data/championsMeetingEditions';

describe('Champions Meeting map', () => {
  const edition = CM_EDITIONS.find((cup) => cup.number === 23);
  const { course } = findUmalatorCourse(edition);
  const model = buildCourseProfile(course);
  it('uses the same Nakayama race segments as the simulator', () => {
    expect(inspectCourse(model, 1333)).toMatchObject({ segment: 'Curva 3', phase: { label: 'Late-race' } });
    expect(inspectCourse(model, 1690).segment).toBe('Reta final');
    expect(inspectCourse(model, 1900).grade).toBe(2);
    expect(inspectCourse(model, 700).grade).toBe(-1.5);
    expect(inspectCourse(model, 2000).segment).toBe('Chegada');
    expect(model.finalStraight).toEqual({ from: 1690, to: 2000 });
  });
  it('computes the profile from slope grade and distance, including descents', () => {
    expect(model.elevation(235)).toBeCloseTo(2.2);
    expect(model.elevation(525)).toBeCloseTo(5.2);
    expect(model.elevation(1025)).toBeCloseTo(-0.8);
    expect(model.elevation(1935)).toBeCloseTo(1.4);
    expect(model.profile.map(({ meters }) => meters)).toEqual([0,125,235,325,525,625,1025,1825,1935,2000]);
  });
  it('labels four phases, including a clean finish and courses without slopes', () => {
    expect(getRacePhases(2000).map(({ from }) => from)).toEqual([0,333,1333,1667]);
    expect(getRacePhase(2000,2000).label).toBe('Trecho final');
    const flat = buildCourseProfile({ distance: 1600 });
    expect(flat.profile).toEqual([{ meters: 0,height: 0 }, { meters: 1600,height: 0 }]);
    expect(inspectCourse(flat,-40).meters).toBe(0);
  });
});
