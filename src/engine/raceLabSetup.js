import { CM_STYLES } from '../data/championsMeetingEditions';

export function createFreeRaceLabSetup(previous, courseId, conditions = previous.freeConditions) {
  return {
    ...previous,
    courseId: String(courseId),
    freeConditions: conditions ?? {},
    umaId: null,
    role: 'race',
    revision: (previous.revision ?? 0) + 1,
  };
}

export function createRaceLabSetup(previous, request) {
  const style = CM_STYLES.some(([id]) => id === request.style) ? request.style : 'PaceChaser';
  return {
    editionNumber: request.editionNumber,
    style,
    umaId: request.umaId || null,
    role: request.role === 'debuff' ? 'debuff' : 'race',
    origin: request.origin ? { editionNumber: request.editionNumber, style } : previous.origin ?? null,
    draftSlots: null,
    revision: (previous.revision ?? 0) + 1,
  };
}
