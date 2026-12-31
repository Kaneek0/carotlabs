import metaWeights from '../data/meta_weights.json';
import { analyzeDeckPortfolio, buildCardPortfolioProfile, buildUmaPortfolioProfile } from './deckPortfolio';
import { getSkillMetaVersion } from './skills/classify';
import { cardConflictsWithUsedChars, getUmaCharacterKey, markCardCharsUsed } from './cardScoring';

const GRADES = [
  [0.79, 'Alta', 'positive'],
  [0.58, 'Boa', 'positive'],
  [0.36, 'Moderada', 'warning'],
  [0, 'Baixa', 'negative'],
];
const cap = (n, max = 1) => Math.max(0, Math.min(max, Number(n) || 0));
const sum = xs => xs.reduce((n, v) => n + (Number(v) || 0), 0);
const statName = stat => stat === 'Wisdom' ? 'Wit' : stat;
const cue = (label, tone, reasons = [], cautions = [], fit = null) => ({
  label, tone, reasons, cautions, reason: reasons[0] || cautions[0] || '', fit,
});
const grade = (fit, reasons, cautions) => {
  const [, label, tone] = GRADES.find(([minimum]) => fit >= minimum) || GRADES.at(-1);
  return cue(label, tone, reasons, cautions, fit);
};
export const synergyToneClass = tone => ({
  positive: 'text-turf', neutral: 'text-ink-secondary', warning: 'text-gold-text', negative: 'text-sakura',
})[tone] || 'text-ink-secondary';

const validProfile = ctx => Boolean(metaWeights.statPriorityByDistanceAndStyle?.[ctx.distance]?.[ctx.style] &&
  ['Turf','Dirt'].includes(ctx.surface));
const resolveMaster = (item, ctx) => item?.master || ctx.repo?.getSupportCard(item?.cardId || item?.id) ||
  (item?.cardType && item?.effectsByLB ? item : null);
const contextOf = (item, ctx) => ({
  distance: ctx.distance || item?.targetDistance || item?.distance,
  style: ctx.style || item?.targetStyle || item?.assignedStyle || item?.style,
  surface: ctx.surface || item?.surface,
  goalMode: ctx.goalMode || item?.goalMode || 'career',
  ...ctx,
});
const profileCache = new WeakMap();
function getProfile(master, ctx) {
  if (!master) return { roles: [], skills: [] };
  const key = [getSkillMetaVersion(),ctx.distance,ctx.style,ctx.surface,ctx.goalMode,ctx.targetStamina,JSON.stringify(ctx.opponentContext || null)].join('|');
  let profiles = profileCache.get(master);
  if (!profiles) { profiles = new Map(); profileCache.set(master,profiles); }
  if (!profiles.has(key)) profiles.set(key,buildCardPortfolioProfile(master,ctx));
  return profiles.get(key);
}
const resolveScenario = ctx => ctx.scenario || ctx.repo?.getScenario?.(ctx.scenarioId);
const actualStats = (card, master) => ({
  ...(master.effectsByLB?.[String(card.uncapLevel ?? (card.isRental ? 4 : 0))] || {}),
  ...(card.cardStats || {}),
});

/** Qualitative estimate, not game points, win probability, or card popularity.
 * Factors describe the current profile and actual source of bonuses.
 */
export function describeCardSynergy(card, context = {}) {
  const ctx = contextOf(card, context);
  const master = resolveMaster(card, ctx);
  if (!master || !validProfile(ctx)) return cue('Sem perfil','neutral',[],['Selecione distância, estratégia e pista.']);
  const umaKey = getUmaCharacterKey(ctx.uma);
  if (umaKey && cardConflictsWithUsedChars(master, new Set([umaKey]))) return cue('Baixa','negative',[],['Carta da mesma personagem: não pode integrar esta build.'],0);
  const stats = actualStats(card, master);
  const weights = metaWeights.statPriorityByDistanceAndStyle[ctx.distance][ctx.style];
  const type = master.cardType;
  const support = ['Friend','Group'].includes(type);
  const scenario = resolveScenario(ctx);
  const link = scenario?.linkCardId === master.id;
  const trackblazer = (scenario?.id || ctx.scenarioId) === 'scenario_mnt';
  const goal = ctx.goalMode;
  const typeFit = support ? (link ? 1 : 0.55) : cap(weights[type] ?? 0.5);
  const reasons = [], cautions = [];
  // Use LB effects, not rarity and not historical frequency, for the explanation.
  const training = cap((Number(stats.friendshipBonus || 0) / 48 +
    Number(stats.specialtyRate || 0) / 100 +
    Number(stats.trainingBonus || 0) / 25 +
    sum(Object.values(stats.statBonus || {})) / 5) / 2.15);
  const starting = sum(Object.values(stats.initialStats || {}));
  const startValue = cap(starting / 150);
  const growth = Number(ctx.uma?.statGains?.[type] || (type === 'Wisdom' ? ctx.uma?.statGains?.Wit : 0)) || 0;
  const portfolio = getProfile(master, ctx);
  const nonConditional = portfolio.skills.filter(s => !s.conditional);
  const conditional = portfolio.skills.filter(s => s.conditional);
  // White hints are compatible potential, not guaranteed receipt.
  const useful = nonConditional.filter(s => goal !== 'team_trials' || s.role !== 'Passiva (Verde)');
  const preferredRoles = ctx.role === 'debuff' ? ['Tática / Debuff','Recuperação'] : goal === 'team_trials' ? ['Velocidade','Aceleração','Largada / Posição']
    : goal === 'champions_meeting' ? ['Aceleração','Velocidade','Recuperação']
    : ['Velocidade','Aceleração','Recuperação','Largada / Posição'];
  const relevantGold = useful.find(s => s.isGold && preferredRoles.includes(s.role));
  const roleCount = new Set(useful.map(s => s.role)).size;
  const skillFactor = cap(useful.length / 5 * 0.57 + roleCount / 3 * 0.18 +
    (relevantGold ? 0.28 : 0) + (conditional.length ? 0.08 : 0));
  const recovery = Number(stats.witFriendshipRecovery || 0) + Number(stats.eventRecovery || 0) / 10;
  const raceBonus = Number(stats.raceBonus || 0);
  const scenarioFactor = link ? 0.20 : trackblazer ? cap(raceBonus / 10) * 0.15 : cap(raceBonus / 15) * 0.04;
  const initialWeight = trackblazer ? 0.24 : goal === 'team_trials' ? 0.20 : 0.16;
  const skillWeight = goal === 'champions_meeting' || goal === 'team_trials' ? 0.37 : 0.30;
  let fit = cap(typeFit * 0.30 + training * (goal === 'career' ? 0.28 : 0.23) +
    skillFactor * skillWeight + startValue * initialWeight + scenarioFactor +
    cap(growth / 20) * 0.07 + cap(recovery / 10) * 0.04);
  const sparkMatches = card.parentSkillMatches?.length || 0;
  if (goal === 'parents' && sparkMatches > 0) {
    fit = cap(fit + 0.16);
    reasons.push('Hints para os White Sparks escolhidos');
  }
  if (link) reasons.push('Carta Link do cenário');
  if (starting >= 30) reasons.push('+' + starting + ' atributos iniciais' + (trackblazer ? ' · útil desde as primeiras corridas' : ''));
  if (trackblazer && raceBonus >= 5) reasons.push(raceBonus + '% Race Bonus no Trackblazer');
  if (relevantGold) reasons.push('Gold compatível: ' + relevantGold.skillName);
  if (useful.length) reasons.push(useful.length + ' hints/skills compatíveis com o perfil');
  if (!support && typeFit >= 0.65) reasons.push('Treina ' + statName(type) + ', atributo relevante');
  if (growth >= 10) reasons.push('Aproveita crescimento de ' + statName(type) + ' da Uma');
  if (training >= 0.6) reasons.push('Bons efeitos de treino no LB atual');
  // The chosen deck matters: a complementary role is useful, a repeated Gold
  // reward may add little. Compare other slots, excluding the card being replaced.
  if (Array.isArray(ctx.deckCards)) {
    const others = ctx.deckCards.filter(c => c && !c.isEmpty && c.cardId !== (card.cardId || master.id) &&
      c.cardId !== ctx.replaceCardId).map(c=>resolveMaster(c,ctx)).filter(Boolean);
    if (others.length) {
      const profiles = others.map(m => getProfile(m,ctx));
      const native = buildUmaPortfolioProfile(ctx.uma,ctx.umaInstance,ctx);
      const roleSet = new Set([...native.roles,...profiles.flatMap(p=>p.roles)]);
      const newRoles = portfolio.roles.filter(role => preferredRoles.includes(role) && !roleSet.has(role));
      if (newRoles.length) {
        fit = cap(fit + 0.06);
        reasons.push('Complementa o deck: ' + newRoles.join(', '));
      }
      const otherGolds = new Set(profiles.flatMap(p=>p.skills.filter(sk=>sk.isGold && !sk.conditional).map(sk=>sk.groupId || sk.skillName)));
      if (useful.some(sk=>sk.isGold && otherGolds.has(sk.groupId || sk.skillName))) {
        fit = cap(fit - 0.05);
        cautions.push('Gold já oferecida por outra carta no deck');
      }
    }
  }
  if (conditional.length) cautions.push('Gold ou recompensa alternativa condicionada a eventos');
  if (!support && typeFit < 0.5) cautions.push(statName(type) + ' tem menor prioridade nesta distância');
  if (card.goldSummary?.primaryGold && !card.goldSummary?.bestCompatibleGold) cautions.push('Gold principal fora do perfil');
  if (!useful.length && !link) cautions.push('Poucos recursos de skills para este perfil');
  if (!reasons.length) reasons.push('Benefícios limitados neste perfil');
  return grade(fit, reasons, cautions);
}

export function describeDeckSynergy(deck, context = {}) {
  const ctx = contextOf(deck, context);
  const raw = ctx.cards || deck?.recommendedDeck || deck?.cards || (Array.isArray(deck) ? deck : []);
  const cards = raw.filter(c => c && !c.isEmpty).map(c => ({...c, master: resolveMaster(c, ctx)})).filter(c => c.master);
  if (!validProfile(ctx)) return cue('Sem perfil','neutral',[],['Selecione distância, estratégia e pista.']);
  if (cards.length < 6) return cue('Incompleta','neutral',[cards.length + '/6 baias preenchidas'],['Monte as seis cartas para avaliar o conjunto.']);
  const used = new Set();
  const trainedKey = getUmaCharacterKey(ctx.uma);
  if (trainedKey) used.add(trainedKey);
  for (const card of cards) {
    if (cardConflictsWithUsedChars(card.master, used)) return cue('Baixa','negative',[],['Conflito de personagem na composição.'],0);
    markCardCharsUsed(card.master, used);
  }
  const port = ctx.portfolio || deck?.portfolio || deck?.harmonySummary?.portfolio ||
    analyzeDeckPortfolio({ ...ctx, deckCards: cards });
  const required = ctx.role === 'debuff' ? ['Tática / Debuff'] : port.requiredRoles?.length ? port.requiredRoles : [...new Set([...(port.covered || []).filter(r =>
    ['Velocidade','Aceleração'].includes(r)), ...(port.missing || []), 'Velocidade','Aceleração'])];
  const missing = required.filter(r => !(port.covered || []).includes(r));
  const coverage = required.length ? 1 - missing.length / required.length : 0;
  const individual = cards.map(card => describeCardSynergy(card, {...ctx,deckCards:cards}));
  const avg = sum(individual.map(c => c.fit)) / cards.length;
  const raceBonus = sum(cards.map(c=>actualStats(c,c.master).raceBonus));
  const trackblazer = (resolveScenario(ctx)?.id || ctx.scenarioId) === 'scenario_mnt';
  const duplication = cap((port.duplicates || []).filter(d => d.isGoldCollision).length / 3) * 0.06;
  const link = cards.some(c => c.cardId === resolveScenario(ctx)?.linkCardId);
  const typeCounts = {};
  cards.forEach(c => { typeCounts[c.master.cardType] = (typeCounts[c.master.cardType] || 0) + 1; });
  const usefulTypes = Object.keys(typeCounts).filter(type => (metaWeights.statPriorityByDistanceAndStyle[ctx.distance][ctx.style][type] || 0) >= 0.65);
  const supportCount = (typeCounts.Friend || 0) + (typeCounts.Group || 0);
  const distinct = new Set(cards.map(c => c.cardId || c.master.id)).size;
  const fit = cap(avg * 0.62 + coverage * 0.29 + cap(usefulTypes.length / 3) * 0.09 +
    (link ? 0.035 : 0) + (trackblazer && raceBonus >= 50 ? 0.045 : 0) - duplication -
    (supportCount > 1 || distinct < 6 ? 0.3 : 0));
  const reasons = [], cautions = [];
  if (port.covered?.length) reasons.push('Cobre ' + port.covered.join(', '));
  if (usefulTypes.length) reasons.push('Treinos relevantes: ' + usefulTypes.map(statName).join(', '));
  if (trackblazer) reasons.push(raceBonus + '% Race Bonus total');
  if (link) reasons.push('Inclui carta Link');
  if (missing.length) cautions.push('Falta cobertura de ' + missing.join(', '));
  if (port.conditionalRoles?.length) cautions.push('Cobertura condicional: ' + port.conditionalRoles.join(', '));
  if (port.duplicates?.length) cautions.push('Há repetição de skills entre as cartas');
  if (trackblazer && raceBonus < 50) cautions.push('Race Bonus abaixo da referência de 50%');
  if (supportCount > 1 || distinct < 6) cautions.push('Composição com conflito de cartas');
  return grade(fit, reasons, cautions);
}

export function describeSwapImpact(delta) {
  return delta > 0 ? 'Melhora a build' : delta < 0 ? 'Menor encaixe na build' : 'Encaixe equivalente';
}
