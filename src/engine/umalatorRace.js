import data from '../data/umalatorGlobalRace.json';
import freeData from '../data/umalatorFreeCourses.json';
import { raceSkillEffect } from './raceSkillPresentation';

export const RACE_STATS = [['speed','Speed'],['stamina','Stamina'],['power','Power'],['guts','Guts'],['wisdom','Wit']];
const STRATEGY = { FrontRunner: 'Nige', Runaway: 'Oonige', PaceChaser: 'Senkou', LateBloomer: 'Sasi', EndRunner: 'Oikomi' };
const GROUND = { Firm: 1, Good: 2, Soft: 3, Heavy: 4 };
const WEATHER = { Sunny: 1, Cloudy: 2, Rainy: 3, Snowy: 4 };
const SEASON = { Spring: 1, Summer: 2, Fall: 3, Winter: 4 };
const TURN = { Right: 1, Left: 2 };
const normalize = (text) => String(text).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('en');
const classify = (id, rarity) => rarity === 6 ? 'evolved' : id.startsWith('9') && id.length === 6 ? 'inherited'
  : rarity >= 3 ? 'unique' : rarity === 2 ? 'gold' : 'normal';
export const RACE_SKILLS = new Map(Object.entries(data.skills).map(([id, [group, name, rarity, , iconId]]) => [
  id, { id, group, name, iconId, effect: raceSkillEffect(iconId), kind: classify(id, rarity), search: normalize(name + ' ' + id) },
]));
const orderedSkills = [...RACE_SKILLS.values()].sort((a,b) => a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id));
export const raceSkillLabel = ({ kind }) => ({ normal: 'Padrão', gold: 'Gold', unique: 'Unique', inherited: 'Herdada', evolved: 'Evoluída' }[kind]);
export const raceSkillName = (id) => RACE_SKILLS.get(id)?.name;
export function searchRaceSkills(query, kind = 'all') {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  return orderedSkills.filter((skill) => (kind === 'all' || skill.kind === kind) && words.every((word) => skill.search.includes(word)));
}
export function getUmalatorMap(courseId) {
  const dimensions = data.maps?.[courseId];
  return dimensions ? { width: dimensions[0], height: dimensions[1], url: import.meta.env.BASE_URL + 'vendor/umalator/maps/' + courseId + '.svg' } : null;
}
const letter = (value) => typeof value === 'string' && /^[SABCDEFG]$/.test(value) ? value : 'G';

const allCmCourses = new Map(Object.values(data.courses).flat().map((item) => [item.id, item.course]));
export const FREE_RACE_LAYOUTS = freeData.layouts.map((entry) => ({
  ...entry,
  course: entry.course ?? allCmCourses.get(entry.id),
}));
const allFreeCourses = new Map(FREE_RACE_LAYOUTS.map((entry) => [entry.id, entry]));

export function findUmalatorCourse(edition) {
  if (edition.courseId != null) return allFreeCourses.get(String(edition.courseId)) ?? null;
  const key = [edition.track, edition.meters, edition.surface].join('|');
  const entries = (data.courses[key] ?? []).filter(({ course }) => !edition.turn || course.turn === TURN[edition.turn]);
  return entries.length === 1 ? entries[0] : null;
}

export function getUmalatorUnique(uma, starCount = Math.max(3, uma.baseRarity || 3)) {
  const outfit = String(uma.rawId || '');
  if (!/^\d{6}$/.test(outfit)) return null;
  const id = String((starCount >= 3 ? 100000 : 10000) + (Number(outfit.slice(-2)) - 1) * 10000 + Number(outfit.slice(1, -2)) * 10 + 1);
  const name = raceSkillName(id);
  return name ? { id, name } : null;
}

export function clampRaceStat(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(1, Math.min(2500, Math.round(n))) : 1;
}

function horse(edition, entrant) {
  const { uma, style, stats, skillIds = [], includeUnique = true, aptitudes = {} } = entrant;
  const starCount = Math.max(1, Math.min(5, Number(entrant.starCount) || Math.max(3, uma.baseRarity || 3)));
  const unique = getUmalatorUnique(uma, starCount);
  const ids = new Map();
  for (const id of [...(includeUnique && unique ? [unique.id] : []), ...skillIds]) {
    const skill = data.skills[id];
    if (skill) ids.set(skill[0], id);
  }
  return {
    outfitId: String(uma.rawId || ''), starCount, strategy: STRATEGY[style] || STRATEGY.PaceChaser,
    speed: clampRaceStat(stats.speed), stamina: clampRaceStat(stats.stamina), power: clampRaceStat(stats.power),
    guts: clampRaceStat(stats.guts), wisdom: clampRaceStat(stats.wisdom),
    surfaceAptitude: letter(aptitudes.surface || uma.surfaceAptitude?.[edition.surface]),
    distanceAptitude: letter(aptitudes.distance || uma.distanceAptitude?.[edition.distance]),
    strategyAptitude: letter(aptitudes.style || uma.styleAptitude?.[style === 'Runaway' ? 'FrontRunner' : style]),
    skills: ids, samplePolicies: new Map(), uniqueLv: Math.max(1, Math.min(6, Number(entrant.uniqueLv) || 1)), mood: 2, popularity: 1,
  };
}

export function raceMessage(edition, entrants, seed = 20261217) {
  const match = findUmalatorCourse(edition);
  if (!match || entrants.length !== 2) return null;
  return { msg: 'compare', data: {
    nsamples: 1, course: match.course,
    racedef: {
      groundCondition: GROUND[edition.condition] ?? GROUND.Firm,
      weather: WEATHER[edition.weather] ?? WEATHER.Sunny,
      season: SEASON[edition.season] ?? SEASON.Spring,
      time: edition.number === 17 ? 3 : 2, grade: 100, skillId: '',
    },
    uma1: horse(edition, entrants[0]), uma2: horse(edition, entrants[1]),
    options: { seed, usePosKeep: true, useCompeteTop: true, useIntChecks: true },
  } };
}

function finish(t, p, distance) {
  const i = p.findIndex((pos) => pos >= distance);
  if (i < 0) throw Error('Amostra sem chegada');
  const prevPos = i ? p[i - 1] : 0;
  const prevTime = i ? t[i - 1] : 0;
  return prevTime + (t[i] - prevTime) * ((distance - prevPos) / (p[i] - prevPos));
}

export function readRace(result, distance) {
  const trace = result?.runData?.medianrun || result?.runData?.minrun;
  if (!trace || trace.t?.length !== 2 || trace.p?.length !== 2) throw Error('Trajetória indisponível');
  const runners = [0, 1].map((i) => {
    const t = trace.t[i]; const p = trace.p[i];
    if (!t?.length || t.length !== p?.length || !t.every(Number.isFinite) || !p.every(Number.isFinite)) throw Error('Trajetória inválida');
    return { t, p, v: trace.v[i], hp: trace.hp[i], events: trace.sk?.[i] ?? new Map(), finish: finish(t, p, distance) };
  });
  return { distance, runners, duration: Math.max(...runners.map((runner) => runner.finish)) };
}

export function raceFrame(runner, distance, elapsed) {
  const t = Math.min(elapsed, runner.finish);
  if (t <= 0) return { meters: 0, speed: 0, hp: runner.hp[0] };
  let lo = 0; let hi = runner.t.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (runner.t[mid] >= t) hi = mid;
    else lo = mid + 1;
  }
  const a = lo - 1;
  const before = a < 0 ? 0 : runner.t[a];
  const f = (t - before) / Math.max(0.0001, runner.t[lo] - before);
  const value = (arr, start = 0) => (a < 0 ? start : arr[a]) * (1 - f) + arr[lo] * f;
  return { meters: elapsed >= runner.finish ? distance : Math.min(distance, value(runner.p)), speed: value(runner.v), hp: value(runner.hp, runner.hp[0]) };
}
