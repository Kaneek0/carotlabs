import raceData from '../../data/umalatorGlobalRace.json';
import { lookupSkillMeta } from './classify';

const skillKey = (name) => String(name ?? '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
const byName = new Map();

for (const [, name, , , icon] of Object.values(raceData.skills)) {
  if (!icon) continue;
  const key = skillKey(name);
  const existing = byName.get(key);
  byName.set(key, existing === undefined || existing === icon ? icon : null);
}

export function findSkillIconId(name) {
  const id = lookupSkillMeta(name)?.id;
  return (id && raceData.skills[id]?.[4]) || byName.get(skillKey(name)) || null;
}
