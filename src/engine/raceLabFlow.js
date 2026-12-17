import { CM_EDITIONS } from '../data/championsMeetingEditions';
import { findUmalatorCourse } from './umalatorRace';

export const RACE_LAB_EDITIONS = CM_EDITIONS.filter((edition) => findUmalatorCourse(edition));
const DEFAULT_EDITION = RACE_LAB_EDITIONS.findLast((edition) => edition.region === 'global');

export function getRaceLabEdition(number) {
  return RACE_LAB_EDITIONS.find((edition) => edition.number === number) || DEFAULT_EDITION;
}
