export const UPGRADE_DISTANCES = ['Sprint', 'Mile', 'Medium', 'Long'];
export const UPGRADE_STYLES = {
  FrontRunner: 'Front Runner',
  PaceChaser: 'Pace Chaser',
  LateBloomer: 'Late Surger',
  EndRunner: 'End Closer',
};

const TYPE_BONUS = {
  Sprint: { Speed: 12, Power: 11, Guts: 6, Wisdom: 4 },
  Mile: { Speed: 10, Power: 10, Wisdom: 6 },
  Medium: { Speed: 8, Stamina: 12, Power: 5, Wisdom: 6 },
  Long: { Stamina: 24, Speed: 8, Wisdom: 6 },
};

export function normalizeUpgradeFocus(focus) {
  return {
    distance: UPGRADE_DISTANCES.includes(focus?.distance) ? focus.distance : 'ALL',
    style: Object.hasOwn(UPGRADE_STYLES, focus?.style) ? focus.style : 'ALL',
  };
}

export function hasUpgradeFocus({ distance, style }) {
  return distance !== 'ALL' || style !== 'ALL';
}

export function fitsUpgradeFocus(uma, focus) {
  const accepted = (grade) => ['S', 'A', 'B'].includes(grade);
  return (focus.distance === 'ALL' || accepted(uma.distanceAptitude?.[focus.distance])) &&
    (focus.style === 'ALL' || accepted(uma.styleAptitude?.[focus.style]));
}

export function matchesUpgradeSlot(slot, focus) {
  return (focus.distance === 'ALL' || slot?.distance === focus.distance) &&
    (focus.style === 'ALL' || slot?.assignedStyle === focus.style);
}

export function explainCardFocus(cardType, analysis, focus) {
  const ranked = analysis?.rankedSkills || [];
  const matches = ranked.filter((skill) => skill.compatible);
  const specialized = matches.filter((skill) =>
    (focus.distance !== 'ALL' && skill.distances?.includes(focus.distance)) ||
    (focus.style !== 'ALL' && skill.styles?.includes(focus.style))
  );
  const typeBonus = TYPE_BONUS[focus.distance]?.[cardType] || 0;
  const skill = specialized[0] || matches[0] || null;
  const reasons = [];
  if (skill) {
    const surfaceNote = skill.surface ? ' · requer ' + skill.surface : '';
    reasons.push('Skill compatível com o foco: ' + skill.skillName + surfaceNote + '. Confira a condição na prova.');
  }
  if (typeBonus >= 8) {
    reasons.push((cardType === 'Wisdom' ? 'Wit' : cardType) + ' ajuda a cobrir o treino de ' + focus.distance + '.');
  }
  if (!skill && typeBonus < 8) reasons.push('Sem skill compatível identificada; avaliada pelo valor de treino.');
  return { bonus: typeBonus + (specialized.length ? 16 + Math.min(3, specialized.length) * 4 : 0), reasons };
}
