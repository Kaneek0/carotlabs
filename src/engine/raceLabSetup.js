import { CM_STYLES } from '../data/championsMeetingEditions';

export function createFreeRaceLabSetup(previous, courseId, conditions = previous.freeConditions) {
  return {
    ...previous,
    preset: null,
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
    origin: request.origin ? { editionNumber: request.editionNumber, style, ...(request.preset?.umaId===request.umaId && request.preset?.editionNumber===request.editionNumber ? {umaId:request.umaId,scenarioId:request.preset.scenarioId,mode:request.preset.mode}: {}) } : previous.origin ?? null,
    draftSlots: null,
    ...(request.preset?.umaId===request.umaId && request.preset?.editionNumber===request.editionNumber && request.preset?.style===style ? {preset:request.preset} : {}),
    revision: (previous.revision ?? 0) + 1,
  };
}
