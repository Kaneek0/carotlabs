import { lookupSkillMeta } from './classify';
import { buildGametoraSkillGuide } from './gametoraGuide';
import { evaluateSkillInMetaContext } from './recommend';

export const SKILL_COMPARISON_LIMIT = 6;

export function createSkillComparisonSlots(names = []) {
  const unique = [...new Set(names.filter(Boolean))].slice(0, SKILL_COMPARISON_LIMIT);
  return Array.from({ length: SKILL_COMPARISON_LIMIT }, (_, index) => unique[index] ?? null);
}

export function changeSkillComparisonSlot(slots, index, name) {
  if (!Number.isInteger(index) || index < 0 || index >= SKILL_COMPARISON_LIMIT) return slots;
  if (name && slots.some((value, i) => i !== index && value === name)) return slots;
  return slots.map((value, i) => i === index ? name || null : value);
}

export function buildSkillComparisonEntry(skill, distance, style) {
  const evaluated = evaluateSkillInMetaContext(skill.skillName, { distance, style, isGoldHint: skill.isGold });
  if (!evaluated) return null;
  const meta = lookupSkillMeta(skill.skillName);
  const guide = buildGametoraSkillGuide(skill.skillName, evaluated);
  const rarity = meta?.rarity;
  const kind = evaluated.isEvolved || rarity === 'evolved' ? 'Evoluída'
    : rarity === 'unique' ? 'Unique'
    : evaluated.isGold ? 'Gold' : 'Padrão';
  return { ...evaluated, guide, kind, conditionCode: meta?.condition?.raw || null,
    condition: guide.documentedCondition || (meta?.condition?.raw ? 'Condição específica não resumida' : 'Sem condição mapeada'),
    hasMetadata: Boolean(meta),
    cards: skill.cards || [],
  };
}
