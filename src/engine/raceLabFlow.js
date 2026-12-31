import { resolveCmEditions } from '../data/championsMeetingEditions';
import { findUmalatorCourse, FREE_RACE_LAYOUTS } from './umalatorRace';

export const getRaceLabEditions = snapshot => resolveCmEditions(snapshot).filter(edition=>findUmalatorCourse(edition));
export const RACE_LAB_EDITIONS = getRaceLabEditions();
const FREE_LAYOUTS_BY_ID = new Map(FREE_RACE_LAYOUTS.map((layout) => [layout.id, layout]));
const TRACKS_BY_NAME = new Map();
for (const layout of FREE_RACE_LAYOUTS) {
  if (!TRACKS_BY_NAME.has(layout.track)) TRACKS_BY_NAME.set(layout.track, { track: layout.track, layouts: [] });
  TRACKS_BY_NAME.get(layout.track).layouts.push(layout);
}
export const FREE_RACE_TRACKS = [...TRACKS_BY_NAME.values()].sort((a,b) => a.track.localeCompare(b.track));
const DISTANCE = { 1: 'Sprint', 2: 'Mile', 3: 'Medium', 4: 'Long' };
const TURN = { 1: 'Right', 2: 'Left', 4: 'Straight' };
export const FREE_RACE_CONDITIONS = {
  condition: ['Firm', 'Good', 'Soft', 'Heavy'],
  weather: ['Sunny', 'Cloudy', 'Rainy', 'Snowy'],
  season: ['Spring', 'Summer', 'Fall', 'Winter'],
};

export function getFreeRaceEdition(courseId, conditions = {}) {
  const entry = FREE_LAYOUTS_BY_ID.get(String(courseId));
  if (!entry) return null;
  const { id, track, label, course } = entry;
  const preset = Object.fromEntries(Object.entries(FREE_RACE_CONDITIONS).map(([key, values]) => [
    key, values.includes(conditions[key]) ? conditions[key] : values[0],
  ]));
  return { courseId: id, number: null, track, label, meters: course.distance,
    distance: DISTANCE[course.distanceType], surface: course.surface === 2 ? 'Dirt' : 'Turf',
    turn: TURN[course.turn], ...preset };
}

export function getRaceLabEdition(number, editions = RACE_LAB_EDITIONS) {
  return editions.find(edition=>edition.number===number) || editions.findLast(edition=>edition.region==='global') || editions[0];
}
