const RECOVERY_ICON = /^(2002|2011|2028)/;
const PASSIVE_ICON = /^(100[1-6]|2018)/;

export function raceSkillEffect(iconId) {
  if (RECOVERY_ICON.test(iconId || '')) return 'recovery';
  if (PASSIVE_ICON.test(iconId || '')) return 'passive';
  return null;
}

export function raceSkillTone(skill) {
  if (skill.kind === 'evolved' || skill.kind === 'gold') return skill.kind;
  return skill.effect || (skill.kind === 'normal' ? 'gray' : skill.kind);
}

export function matchesRaceSkillFilter(skill, filter) {
  if (filter === 'all') return true;
  if (filter === 'gray') return raceSkillTone(skill) === 'gray';
  return skill.kind === filter || skill.effect === filter;
}

export function withRaceSkill(selected, skill, catalog) {
  return [...selected.filter((id) => catalog.get(id)?.group !== skill.group), skill.id];
}
