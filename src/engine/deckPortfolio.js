import metaWeights from '../data/meta_weights.json';
import {
  evaluateSkillFit,
  getEvolvedSkillsForUma,
  isNonSkillStatHint,
  staminaMargin,
} from './SkillRecommender';

const ALL_TRACKED_ROLES = [
  'Velocidade',
  'Aceleração',
  'Recuperação',
  'Largada / Posição',
  'Tática / Debuff',
];

/**
 * Extrai perfil leve e reutilizável das skills de uma carta para cálculo de
 * cobertura de papéis e duplicidade (`groupId` / nome) durante montagem e busca de decks.
 */
export function buildCardPortfolioProfile(
  cardMaster,
  { distance = 'Mile', style = 'FrontRunner', surface = 'Turf', goalMode = 'career', targetStamina = null, opponentContext = null } = {}
) {
  if (!cardMaster) {
    return {
      cardId: null,
      cardName: '',
      roles: [],
      skills: [],
    };
  }

  const seenSkillNames = new Set();
  const rolesSet = new Set();
  const skills = [];

  const hints = Array.isArray(cardMaster.hints) ? cardMaster.hints : [];
  const goldSkills = Array.isArray(cardMaster.goldSkillInfo?.goldSkills)
    ? cardMaster.goldSkillInfo.goldSkills
    : [];
  const normalizeSkillName = (name) => String(name || '').trim().toLowerCase();
  const goldSet = new Set(goldSkills.map(normalizeSkillName).filter(Boolean));
  const goldInfo = cardMaster.goldSkillInfo || {};
  // "guaranteed" describes the event reward conditional on completing its chain.
  // The source does not provide individual branch probabilities. Multiple Gold
  // alternatives cannot be treated as simultaneous rewards without explicit proof.
  const goldAvailable = goldInfo.goldSkillStatus === 'guaranteed' &&
    !goldInfo.isGoldRng && !goldInfo.chainBreakRisk && goldSet.size === 1;
  const conditionalRoles = new Set();

  const registerSkill = (skillName, isGold) => {
    if (!skillName || isNonSkillStatHint(skillName)) return;
    const norm = normalizeSkillName(skillName);
    if (seenSkillNames.has(norm)) return;
    seenSkillNames.add(norm);

    const fit = evaluateSkillFit(skillName, {
      distance,
      style,
      surface,
      isGoldHint: isGold,
      goalMode,
      targetStamina,
      opponentContext,
      strictDistance: true,
    });
    if (!fit) return;

    const conditional = isGold && !goldAvailable;
    if (ALL_TRACKED_ROLES.includes(fit.role)) {
      (conditional ? conditionalRoles : rolesSet).add(fit.role);
    }
    skills.push({
      conditional,
      conditionalReason: conditional
        ? goldSet.size > 1 ? 'alternative_gold_reward' : 'uncertain_gold_reward'
        : null,
      skillName: fit.skillName,
      normalizedName: norm,
      groupId: fit.groupId || null,
      role: fit.role,
      isGold: Boolean(fit.isGold || isGold),
      isEvolved: Boolean(fit.isEvolved),
      fitScore: fit.fitScore,
    });
  };

  goldSkills.forEach((g) => registerSkill(g, true));
  hints.forEach((h) => registerSkill(h, goldSet.has(normalizeSkillName(h))));

  return {
    cardId: cardMaster.id,
    cardName: cardMaster.name || cardMaster.id,
    roles: Array.from(rolesSet),
    conditionalRoles: Array.from(conditionalRoles),
    skills,
  };
}

/**
 * Extrai skills compatíveis vindas da própria Uma (Awakening desbloqueadas + Inatas).
 */
export function buildUmaPortfolioProfile(
  uma,
  umaInstance,
  { distance = 'Mile', style = 'FrontRunner', surface = 'Turf', goalMode = 'career', targetStamina = null, opponentContext = null } = {}
) {
  if (!uma) return { roles: [], skills: [] };
  const potentialLevel = Number(umaInstance?.potentialLevel) || 5;
  const umaEvolutions = getEvolvedSkillsForUma(uma);
  const seenNames = new Set();
  const rolesSet = new Set();
  const skills = [];

  const pushFit = (fit, sourceLabel, isGold, isEvolved = false) => {
    if (!fit) return;
    const norm = String(fit.skillName || '').trim().toLowerCase();
    if (seenNames.has(norm)) return;
    seenNames.add(norm);
    if (ALL_TRACKED_ROLES.includes(fit.role)) {
      rolesSet.add(fit.role);
    }
    skills.push({
      skillName: fit.skillName,
      normalizedName: norm,
      groupId: fit.groupId || null,
      role: fit.role,
      isGold: Boolean(fit.isGold || isGold),
      isEvolved: Boolean(fit.isEvolved || isEvolved),
      sourceLabel,
    });
  };

  (uma.awakeningSkills || []).forEach((sk) => {
    if (potentialLevel < sk.potentialLevel) return;
    const matchedEvos =
      sk.evolvedSkills?.length > 0
        ? sk.evolvedSkills
        : umaEvolutions.filter(
            (ev) => ev.potentialLevel === sk.potentialLevel || ev.baseSkillName === sk.skillName
          );
    const primaryEvo = matchedEvos[0] || null;
    const fit =
      (primaryEvo &&
        evaluateSkillFit(primaryEvo.name, {
          distance,
          style,
          surface,
          isGoldHint: true,
          isEvolvedHint: true,
          goalMode,
          targetStamina,
          opponentContext,
          strictDistance: true,
        })) ||
      evaluateSkillFit(sk.skillName, {
        distance,
        style,
        surface,
        isGoldHint: sk.isGold,
        goalMode,
        targetStamina,
        opponentContext,
        strictDistance: true,
      });
    pushFit(fit, `${uma.name} (Awakening Lv${sk.potentialLevel})`, sk.isGold, Boolean(primaryEvo));
  });

  (uma.innateSkills || []).forEach((skName) => {
    const fit = evaluateSkillFit(skName, {
      distance,
      style,
      surface,
      goalMode,
      targetStamina,
      opponentContext,
      strictDistance: true,
    });
    pushFit(fit, `${uma.name} (Nativa)`, false);
  });

  return { roles: Array.from(rolesSet), skills };
}

/**
 * Calcula a cobertura de papéis do deck e penaliza lacunas e duplicidades
 * (mesma skill ou mesmo `groupId` fornecidos por múltiplas fontes).
 *
 * Retorna `portfolio = { covered, missing, duplicates, ... }`.
 */
export function analyzeDeckPortfolio({
  uma = null,
  umaInstance = null,
  deckCards = [],
  distance = 'Mile',
  style = 'FrontRunner',
  surface = 'Turf',
  goalMode = 'career',
  targetStamina = null,
  opponentContext = null,
  umaProfile: precomputedUmaProfile = null,
  cardProfilesById = null,
} = {}) {
  const cfg = metaWeights.deckPortfolio || {};
  const coverageBonuses = cfg.coverageBonuses || {};
  const missingPenalties = cfg.missingPenalties || {};
  const dupPenaltyPerExtra = cfg.duplicatePenaltyPerExtra ?? -16;
  const dupWhiteMult = cfg.duplicateWhiteMultiplier ?? 0.125;

  const marginInfo = staminaMargin({ distance, style, targetStamina, goalMode });
  const recoveryThreshold = cfg.recoveryMarginThreshold ?? 0.06;
  const needsRecovery = marginInfo.marginRatio < recoveryThreshold || marginInfo.needsRecovery;

  const requiredRoles = ['Velocidade', 'Aceleração'];
  if (needsRecovery) {
    requiredRoles.push('Recuperação');
  }
  if (style === 'FrontRunner') {
    requiredRoles.push('Largada / Posição');
  }
  if (opponentContext) {
    requiredRoles.push('Tática / Debuff');
  }

  const umaProf =
    precomputedUmaProfile ||
    buildUmaPortfolioProfile(uma, umaInstance, {
      distance,
      style,
      surface,
      goalMode,
      targetStamina,
      opponentContext,
    });

  const roleCounts = Object.fromEntries(ALL_TRACKED_ROLES.map((r) => [r, 0]));
  const coveredSet = new Set();
  const collisionBuckets = new Map();
  const conditionalSkills = [];
  const conditionalRoleSet = new Set();

  const trackSourceSkills = (sourceName, profile) => {
    (profile?.roles || []).forEach((r) => {
      if (r in roleCounts) {
        coveredSet.add(r);
      }
    });
    (profile?.skills || []).forEach((sk) => {
      if (sk.conditional) {
        conditionalSkills.push({ ...sk, sourceName });
        if (sk.role in roleCounts) conditionalRoleSet.add(sk.role);
        // No certainty: never claim coverage or penalize a Gold collision
        // for a reward that may not be obtained.
        return;
      }
      if (sk.role in roleCounts) {
        roleCounts[sk.role] += 1;
        coveredSet.add(sk.role);
      }
      const key = sk.groupId ? `group:${sk.groupId}` : `name:${sk.normalizedName}`;
      let bucket = collisionBuckets.get(key);
      if (!bucket) {
        bucket = {
          key,
          groupId: sk.groupId || null,
          role: sk.role,
          skillNames: new Set(),
          sources: new Set(),
          goldSources: new Set(),
          hasGold: false,
          hasEvolved: false,
        };
        collisionBuckets.set(key, bucket);
      }
      bucket.skillNames.add(sk.skillName);
      bucket.sources.add(sourceName);
      if (sk.isGold || sk.isEvolved) {
        bucket.hasGold = true;
        if (sk.isEvolved) bucket.hasEvolved = true;
        bucket.goldSources.add(sourceName);
      }
    });
  };

  if (umaProf?.skills?.length > 0) {
    trackSourceSkills(uma?.name || 'Uma', umaProf);
  }

  (deckCards || []).forEach((item) => {
    const cardId = item?.cardId || item?.master?.id;
    const master = item?.master;
    let cardProf = cardId ? cardProfilesById?.get(cardId) : null;
    if (!cardProf) {
      cardProf = buildCardPortfolioProfile(master, {
        distance,
        style,
        surface,
        goalMode,
        targetStamina,
        opponentContext,
      });
      if (cardId && cardProfilesById) {
        cardProfilesById.set(cardId, cardProf);
      }
    }
    const srcName = master?.name || cardProf.cardName || cardId || 'Carta';
    trackSourceSkills(srcName, cardProf);
  });

  const covered = ALL_TRACKED_ROLES.filter((r) => coveredSet.has(r));
  const missing = requiredRoles.filter((r) => !coveredSet.has(r));

  const duplicates = [];
  let duplicatePenalty = 0;
  collisionBuckets.forEach((bucket) => {
    if (bucket.sources.size <= 1) return;
    const extraCount = bucket.sources.size - 1;
    // Penalidade cheia apenas quando >= 2 fontes entregam skill Gold ou Evolved no mesmo grupo/nome
    const isGoldCollision = bucket.goldSources.size >= 2;
    const goldExtraCount = Math.max(0, bucket.goldSources.size - 1);
    const whiteExtraCount = Math.max(0, extraCount - goldExtraCount);
    const whiteStepPenalty = Math.round(dupPenaltyPerExtra * dupWhiteMult);
    duplicatePenalty += goldExtraCount * dupPenaltyPerExtra + whiteExtraCount * whiteStepPenalty;
    duplicates.push({
      key: bucket.key,
      groupId: bucket.groupId,
      role: bucket.role,
      skillNames: Array.from(bucket.skillNames),
      sources: Array.from(bucket.sources),
      count: bucket.sources.size,
      isGoldCollision,
    });
  });

  duplicates.sort((a, b) => {
    if (a.isGoldCollision !== b.isGoldCollision) return a.isGoldCollision ? -1 : 1;
    return b.count - a.count;
  });

  let coverageScore = 0;
  covered.forEach((role) => {
    coverageScore += coverageBonuses[role] ?? 0;
  });

  let missingPenalty = 0;
  missing.forEach((role) => {
    missingPenalty += missingPenalties[role] ?? 0;
  });

  const netAdjustment = Math.round(coverageScore + missingPenalty + duplicatePenalty);

  return {
    covered,
    missing,
    requiredRoles,
    conditionalSkills,
    conditionalRoles: ALL_TRACKED_ROLES.filter((r) => conditionalRoleSet.has(r) && !coveredSet.has(r)),
    duplicates,
    roleCounts,
    coverageScore,
    missingPenalty,
    duplicatePenalty,
    netAdjustment,
    staminaMargin: marginInfo,
  };
}
