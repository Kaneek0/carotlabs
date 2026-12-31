import { lookupSkillMeta } from './classify';
import { staminaMargin } from './skillValue';
import { parentSkillKey, parentSparkChance } from '../parentTraining';

const SOURCE_LABELS = {
  unique: 'Já vem com a Uma',
  awakening: 'Awakening desbloqueado',
  locked: 'Awakening bloqueado',
  innate: 'Hint nativo',
  hint: 'Hint da carta',
  event: 'Evento da carta',
  rng: 'Evento com RNG',
  unknownEvent: 'Evento sem chance confirmada',
};

export function buildSimulatorSkillPlan(skills, context = {}) {
  const margin = staminaMargin(context);
  const needsRecovery = margin.needsRecovery;
  const all = skills.map((skill) => {
    const meta = lookupSkillMeta(skill.baseSkillName || skill.skillName);
    const source = skill.acquisition;
    const baseCost = Number(meta?.cost) > 0 && source !== 'unique' ? Number(meta.cost) : null;
    const group = meta?.groupId || skill.groupId;
    const groupKey = group != null && Number(group) !== 0 ? String(group) : null;
    const efficiencyBonus = baseCost ? Math.max(-4, Math.min(4, (180 - baseCost) / 20)) : 0;
    const accessAdjustment = source === 'unknownEvent' ? -8 : source === 'hint' ? -2 : 0;
    const parentKey = context.goalMode === 'parents' ? parentSkillKey(skill.skillName) : null;
    const selectedSpark = Boolean(parentKey && context.parentGoal?.skills?.includes(parentKey));
    return { ...skill, selectedSpark, sparkChance: parentKey ? parentSparkChance(skill.skillName) : null, source, sourceText: SOURCE_LABELS[source], baseCost, groupKey,
      purchaseRank: skill.fitScore + efficiencyBonus + accessAdjustment + (context.goalMode === 'parents' && skill.isGold ? 12 : 0) + (selectedSpark ? 100 : 0) };
  }).sort((a, b) => b.purchaseRank - a.purchaseRank || a.skillName.localeCompare(b.skillName));

  const eligible = all.filter((s) => s.source !== 'unique' && s.source !== 'locked' && !s.conditionalEvolution &&
    (!s.partialDistance || s.selectedSpark) && (context.goalMode === 'parents' || s.role !== 'Tática / Debuff') &&
    (context.goalMode !== 'team_trials' || s.role !== 'Passiva (Verde)'));
  const picks = [];
  const used = new Set();
  const add = (skill, priorityReason) => {
    if (!skill || picks.length >= (context.goalMode === 'parents' ? 12 : 6)) return;
    const key = skill.groupKey || skill.skillName;
    if (used.has(key)) return;
    used.add(key);
    picks.push({ ...skill, priorityReason });
  };
  if (context.goalMode === 'parents') {
    eligible.forEach(skill => add(skill, skill.isGold
      ? 'Gold aprendida: gera um sorteio de White Spark da skill base com chance-base de 40%.'
      : 'Skill aprendida compatível com a linhagem; pode gerar White Spark.'));
    const selected = new Map(picks.map(s => [s.skillName, s.priorityReason]));
    return { all: all.map(s => ({ ...s, priorityReason: selected.get(s.skillName) || null })), priorities: picks,
      needsRecovery: false, recoveryGap: false, staminaTarget: margin.stamina };
  }
  const forRole = (role) => eligible.find((s) => s.role === role && !used.has(s.groupKey || s.skillName));
  const recovery = forRole('Recuperação');
  if (needsRecovery) add(recovery, 'A meta de Stamina da build indica margem apertada.');
  add(forRole('Aceleração'), 'Melhor opção de aceleração entre as fontes desta build.');
  add(forRole('Velocidade'), 'Melhor opção de velocidade entre as fontes desta build.');
  eligible.forEach((skill) => {
    if (skill.role === 'Recuperação' && (!needsRecovery || picks.some((p) => p.role === skill.role))) return;
    add(skill, 'Compatível com a distância, o estilo e a pista da build.');
  });

  const selected = new Map(picks.map((s) => [s.skillName, s.priorityReason]));
  return {
    all: all.map((s) => ({ ...s, priorityReason: selected.get(s.skillName) || null })),
    priorities: picks,
    needsRecovery,
    recoveryGap: needsRecovery && !recovery,
    staminaTarget: margin.stamina,
  };
}
