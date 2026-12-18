export const SUPPORT_STATS = ['Speed', 'Stamina', 'Power', 'Guts', 'Wit'];

// URA Finale (Global), facility Lv. 1, after the July 2026 update.
// https://mihonostudios.com/guides/training#the-choices-every-turn
export const REFERENCE_TRAININGS = {
  Speed: { Speed: 11, Power: 6, 'Skill Pts': 4 },
  Stamina: { Stamina: 10, Guts: 6, 'Skill Pts': 4 },
  Power: { Stamina: 6, Power: 9, 'Skill Pts': 4 },
  Guts: { Speed: 5, Power: 5, Guts: 8, 'Skill Pts': 4 },
  Wit: { Speed: 2, Wit: 10, 'Skill Pts': 5 },
};

const numeric = (n) => Number(n) || 0;

export function readSupportEffect(effects, key, stat) {
  if (!stat) return numeric(effects?.[key]);
  const values = effects?.[key];
  return numeric(values?.[stat] ?? (stat === 'Wit' ? values?.Wisdom : undefined));
}

export function compareSupportEffect(card, lb, level, key, stat) {
  const effects = card.effectsByLB?.[lb];
  const unique = card.fixedUnique;
  const extra = unique && level >= unique.unlockLevel ? readSupportEffect(unique.effects, key, stat) : 0;
  const supplemental = stat ? undefined : card.comparisonSupport?.[lb]?.[key];
  const total = supplemental ?? readSupportEffect(effects, key, stat);
  return { base: total - extra, extra, total };
}

export function estimateReferenceTraining(card, lb, level, type, includeUnique) {
  const train = REFERENCE_TRAININGS[type];
  if (!train || !card) return {};
  const effective = (key, stat) => {
    const effect = compareSupportEffect(card, lb, level, key, stat);
    return includeUnique ? effect.total : effect.base;
  };
  const specialty = card.cardType === 'Wisdom' ? 'Wit' : card.cardType;
  const friendship = specialty === type ? 1 + effective('friendshipBonus') / 100 : 1;
  const mood = 1 + 0.2 * (1 + effective('moodEffect') / 100);
  const training = 1 + effective('trainingBonus') / 100;
  return Object.fromEntries(Object.entries(train).map(([stat, base]) => {
    const bonus = stat === 'Skill Pts' ? effective('skillPointBonus') : effective('statBonus', stat);
    const estimated = Math.floor((base + bonus) * friendship * mood * training * 1.05 + 1e-9);
    return [stat, estimated];
  }));
}
