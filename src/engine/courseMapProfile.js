const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function getRacePhases(distance) {
  // The visual axis shows whole metres; the race engine keeps its original precision.
  const points = [0, Math.round(distance / 6), Math.round(distance * 2 / 3), Math.round(distance * 5 / 6), distance];
  return ['Largada', 'Meio da corrida', 'Late-race', 'Trecho final'].map((label, index) => ({
    label, from: points[index], to: points[index + 1],
  }));
}

export function getRacePhase(distance, meters) {
  const phases = getRacePhases(distance);
  const m = clamp(meters, 0, distance);
  return phases.find((phase) => m >= phase.from && m < phase.to) || phases.at(-1);
}

export function buildCourseProfile(course) {
  const { distance } = course;
  const slopes = (course.slopes ?? []).map(({ start, length, slope }) => ({
    from: clamp(start, 0, distance), to: clamp(start + length, 0, distance), grade: slope / 10000,
  })).filter(({ from, to, grade }) => from < to && grade !== 0);
  const straights = (course.straights ?? []).map(({ start, end }) => ({
    from: clamp(start, 0, distance), to: clamp(end, 0, distance),
  })).filter(({ from, to }) => from < to);
  const corners = (course.corners ?? []).map(({ start, length }, index) => ({
    from: clamp(start, 0, distance), to: clamp(start + length, 0, distance), label: 'Curva ' + (index + 1),
  })).filter(({ from, to }) => from < to);
  const elevation = (meters) => slopes.reduce((total, slope) => total + slope.grade / 100 * clamp(meters - slope.from, 0, slope.to - slope.from), 0);
  const breakpoints = [...new Set([0, distance, ...slopes.flatMap(({ from, to }) => [from, to])])].sort((a,b) => a - b);
  const profile = breakpoints.map((meters) => ({ meters, height: elevation(meters) }));
  const min = Math.min(...profile.map((p) => p.height));
  const max = Math.max(...profile.map((p) => p.height));
  const finalStraight = straights.find(({ to }) => to === distance);
  return { distance, slopes, straights, corners, profile, min, max, finalStraight, elevation };
}

export function inspectCourse(model, meters) {
  const m = clamp(meters, 0, model.distance);
  const inSegment = ({ from, to }) => m >= from && m < to;
  return {
    meters: m,
    phase: getRacePhase(model.distance, m),
    segment: m === model.distance ? 'Chegada' : model.corners.find(inSegment)?.label
      || (model.finalStraight && inSegment(model.finalStraight) ? 'Reta final' : model.straights.some(inSegment) ? 'Reta' : 'Trecho do percurso'),
    grade: model.slopes.find(inSegment)?.grade || 0,
    height: model.elevation(m),
  };
}
