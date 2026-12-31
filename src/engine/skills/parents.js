import {
  APTITUDE_RANK_VALUE,
  DISTANCE_LABELS,
  TEAM_TRIALS_ULTIMATE_CATALOG,
} from '../../data/skillTables';
import {
  UMA_MOE_LINEAGE_PLANNER_URL,
  buildUmaMoeDatabaseUrl,
  computeParentLineageSummary,
  getParentLineageAffinity,
  getUmaMoeBaseId,
  getUmaMoeCharacterId,
  getUmaMoePairAffinity,
  getUmaMoeSupportCardId,
  getUmaMoeUniqueFactorId,
  normalizeWhiteSparksList,
  normalizeUniqueSparkStars,
  scoreUmaMoeParentPair,
} from '../UmaMoeParentHelper';
import {
  computeBlueSparkPlan,
  computePinkSparkPlan,
  computeWhiteSparkPlan,
} from './sparks';
import { rankTeamTrialsParentEntries, resolveTeamTrialsParentMeta } from './teamTrialsParentMeta';

export function buildCoreParentRecommendations({
  uma,
  scenario,
  surface = 'Turf',
  distance = 'Mile',
  style = 'FrontRunner',
  recommendedDeck = [],
  prioritySkills = [],
  allUmas = [],
  ownedUmas = [],
  ownedParents = [],
  allCards = [],
  goalMode = 'career',
  parentUsageSnapshot,
}) {
  const cardById = new Map((allCards || []).map((c) => [c.id, c]));
  const ownedByUmaId = new Map((ownedUmas || []).map((u) => [u.umaId, u]));
  const ownedByBaseName = new Map();
  (ownedUmas || []).forEach((ou) => {
    const m = allUmas.find((u) => u.id === ou.umaId);
    if (m && m.name !== uma.name) {
      const prev = ownedByBaseName.get(m.name);
      if (!prev || (ou.starUnlock || 0) > (prev.instance.starUnlock || 0)) {
        ownedByBaseName.set(m.name, { instance: ou, master: m });
      }
    }
  });

  const umaById = new Map((allUmas || []).map((u) => [u.id, u]));
  const targetUmaMoeId = getUmaMoeCharacterId(uma);
  const targetUmaMoeBaseId = getUmaMoeBaseId(uma);

  const blueSparkPlan = computeBlueSparkPlan({ uma, distance, style, recommendedDeck, cardById });
  const pinkSparkPlan = computePinkSparkPlan({ uma, surface, distance, style });
  const whiteSparkPlan = computeWhiteSparkPlan({
    style,
    distance,
    surface,
    prioritySkills,
    scenario,
  });

  const hasDeckStaminaCard = (recommendedDeck || []).some((c) => {
    const m = c.master || cardById.get(c.cardId);
    return m?.cardType === 'Stamina';
  });

  const rentalCard = (recommendedDeck || []).find((c) => c.isRental) || null;
  const rentalCardMaster = rentalCard
    ? rentalCard.master || cardById.get(rentalCard.cardId)
    : null;
  const rentalCardMoeId = rentalCardMaster ? getUmaMoeSupportCardId(rentalCardMaster) : null;

  const blueFilter = blueSparkPlan.factorId
    ? [[blueSparkPlan.factorId, blueSparkPlan.minStars || 6, 9]]
    : [];
  const pinkFilter = pinkSparkPlan.factorId
    ? [[pinkSparkPlan.factorId, pinkSparkPlan.minStars || 1, 9]]
    : [];
  const optionalWhiteIds = whiteSparkPlan.optionalWhiteFactorIds || [];

  const isTeamTrials = goalMode === 'team_trials';
  const observedContext = isTeamTrials ? resolveTeamTrialsParentMeta({ uma, surface, distance, style }, parentUsageSnapshot) : null;
  const candidateEntries = observedContext ? rankTeamTrialsParentEntries(observedContext, { surface, distance, style }) : TEAM_TRIALS_ULTIMATE_CATALOG;
  const scoredUltimates = [];
  const seenBaseNames = new Set([uma.name]);

  candidateEntries.forEach((entry) => {
    const master = umaById.get(entry.umaId);
    if (!master || seenBaseNames.has(master.name)) return;
    if (!isTeamTrials && !entry.surfaces.includes(surface)) return;

    const parentMoeId = getUmaMoeCharacterId(master);
    const parentBaseId = getUmaMoeBaseId(master);
    if (targetUmaMoeBaseId && parentBaseId === targetUmaMoeBaseId) return;

    let metaScore = isTeamTrials ? entry.metaScore : entry.baseWeight;
    if (!isTeamTrials) {
      if (entry.styles.includes(style)) metaScore += 25;
      else metaScore -= 30;
      if (entry.distances.includes(distance)) metaScore += 18;
      else metaScore -= 25;
      if (surface === 'Dirt' && entry.surfaces[0] === 'Dirt') metaScore += 14;
    }

    if (
      goalMode === 'career' &&
      entry.careerEnduranceBonus &&
      (distance === 'Medium' || distance === 'Long') &&
      !hasDeckStaminaCard
    ) {
      metaScore += entry.careerEnduranceBonus;
    }

    if (metaScore < 72) return;

    const aff2 = getUmaMoePairAffinity(uma, master);
    const matchScore = Math.round(metaScore + aff2 * 0.6);

    const ownedExact = ownedByUmaId.get(master.id) || null;
    const ownedAlt = ownedByBaseName.get(master.name) || null;

    scoredUltimates.push({
      umaId: master.id,
      umaMoeId: parentMoeId,
      umaMoeBaseId: parentBaseId,
      uniqueSparkId: getUmaMoeUniqueFactorId(master),
      umaName: master.name,
      umaTitle: master.title || '',
      uniqueSkillName: entry.inheritedSkillName || master.uniqueSkillName || 'Habilidade Única',
      ...(isTeamTrials ? { observedUsage: entry.observedUsage || null, recommendationSource: entry.recommendationSource, recommendInherited: entry.recommendInherited } : {}),
      umaMaster: master,
      priority: entry.priority,
      role: entry.role,
      reason: entry.reason,
      metaScore,
      aff2ToTarget: aff2,
      matchScore,
      ownedByUser: Boolean(ownedExact),
      ownedSameCharacter: !ownedExact && Boolean(ownedAlt),
      ownedInstance: ownedExact,
      umaMoeSearchUrl: buildUmaMoeDatabaseUrl({
        targetUmaId: targetUmaMoeId,
        mainParentId: parentMoeId,
        blueSparks: blueFilter,
        pinkSparks: pinkSparkPlan.hasUrgentFix ? pinkFilter : [],
        optionalWhiteFactorIds: optionalWhiteIds,
      }),
      umaMoeBroadUrl: buildUmaMoeDatabaseUrl({
        targetUmaId: targetUmaMoeId,
        mainParentId: parentMoeId,
        optionalWhiteFactorIds: optionalWhiteIds,
      }),
    });
  });

  scoredUltimates.sort((a, b) => {
    if (isTeamTrials) {
      const observedDiff = Number(b.recommendationSource === 'observed') - Number(a.recommendationSource === 'observed');
      if (observedDiff) return observedDiff;
      const usageDiff = (b.observedUsage?.count || 0) - (a.observedUsage?.count || 0);
      if (usageDiff) return usageDiff;
      const purchasedDiff = (b.observedUsage?.inheritedSkillCount || 0) - (a.observedUsage?.inheritedSkillCount || 0);
      if (purchasedDiff) return purchasedDiff;
    }
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return b.aff2ToTarget - a.aff2ToTarget;
  });

  const ultByName = new Map(scoredUltimates.map((u) => [u.umaName, u]));
  const ultById = new Map(scoredUltimates.map((u) => [u.umaId, u]));
  const bluePrimaryTarget =
    blueSparkPlan?.factorLabel === 'Wit' ? 'Wisdom' : blueSparkPlan?.factorLabel;
  const blueSecondaryTarget =
    blueSparkPlan?.secondaryFactorLabel === 'Wit' ? 'Wisdom' : blueSparkPlan?.secondaryFactorLabel;
  const urgentPinkTarget = pinkSparkPlan?.hasUrgentFix
    ? pinkSparkPlan.items?.find((i) => i.urgent)?.categoryKey || null
    : null;
  const urgentPinkValue = urgentPinkTarget === 'surface' ? surface : urgentPinkTarget === 'style' ? style : distance;
  const wantedWhiteSet = new Set(
    (whiteSparkPlan?.skills || []).map((s) => String(s.name || '').toLowerCase())
  );
  const scenarioSparkLabel = String(whiteSparkPlan?.scenarioFactor?.label || '').toLowerCase();

  const allSavedParentsMatch = (ownedParents || [])
    .map((p) => {
      const m = umaById.get(p?.umaId);
      if (!m) return null;
      const baseId = getUmaMoeBaseId(m);
      if ((targetUmaMoeBaseId && baseId === targetUmaMoeBaseId) || m.name === uma.name) {
        return null;
      }

      const lineage = computeParentLineageSummary(p);
      const uniqueStars = normalizeUniqueSparkStars(p.uniqueStars);
      const lineageAffinity = getParentLineageAffinity(uma, m, p.legacyOrigin || []);
      const aff2 = lineageAffinity.targetToParent;

      const blueBreakdown = lineage.blueBreakdown || { [p.blueStat || 'Power']: p.blueStars || 9 };
      const pinkBreakdown = lineage.pinkBreakdown || { [p.pinkAptitude || 'Mile']: p.pinkStars || 3 };

      const primaryBlueQty = bluePrimaryTarget ? blueBreakdown[bluePrimaryTarget] || 0 : 0;
      const secondaryBlueQty = blueSecondaryTarget ? blueBreakdown[blueSecondaryTarget] || 0 : 0;

      let blueMatchType = 'neutral';
      let blueScore = 8 * Math.min((lineage.totalBlueStars || 1) / 9, 1);
      if (primaryBlueQty > 0) {
        blueMatchType = 'primary';
        blueScore = 36 * Math.min(primaryBlueQty / 9, 1.15) + secondaryBlueQty * 2;
      } else if (secondaryBlueQty > 0) {
        blueMatchType = 'secondary';
        blueScore = 24 * Math.min(secondaryBlueQty / 9, 1.1);
      }

      const urgentPinkQty = pinkSparkPlan?.hasUrgentFix ? pinkBreakdown[urgentPinkValue] || 0 : 0;
      const distPinkQty = pinkBreakdown[distance] || 0;
      const stylePinkQty = pinkBreakdown[style] || 0;
      const surfacePinkQty = pinkBreakdown[surface] || 0;

      let pinkMatchType = 'neutral';
      let pinkScore = 4 * Math.min((lineage.totalPinkStars || 1) / 3, 2);
      if (urgentPinkQty > 0) {
        pinkMatchType = 'urgent';
        pinkScore = 34 * Math.min(urgentPinkQty / 3, 2.2);
      } else if (distPinkQty > 0) {
        pinkMatchType = 'distance';
        pinkScore = 24 * Math.min(distPinkQty / 3, 2.2);
      } else if (stylePinkQty > 0) {
        pinkMatchType = 'style';
        pinkScore = 16 * Math.min(stylePinkQty / 3, 2);
      } else if (surfacePinkQty > 0) {
        pinkMatchType = 'surface';
        pinkScore = 12 * Math.min(surfacePinkQty / 3, 2);
      }

      const whiteSparks =
        lineage.combinedWhiteSparks && lineage.combinedWhiteSparks.length > 0
          ? lineage.combinedWhiteSparks
          : normalizeWhiteSparksList(p.whiteSparks, 36, 9);
      const matchedWhiteSparks = whiteSparks
        .filter((ws) => {
          const norm = ws.name.toLowerCase();
          return (
            wantedWhiteSet.has(norm) ||
            (scenarioSparkLabel && norm.includes(scenarioSparkLabel)) ||
            norm === 'ura finale'
          );
        })
        .map((ws) => ws.name);
      const matchedStarWeight = whiteSparks
        .filter((ws) => matchedWhiteSparks.includes(ws.name))
        .reduce((acc, ws) => acc + 6 + Math.min(9, ws.stars) * 1.4, 0);
      const whiteScore =
        Math.min(38, matchedStarWeight) + Math.min(12, whiteSparks.length * 1.2);

      const ultMatch = isTeamTrials ? ultById.get(m.id) : ultByName.get(m.name);
      const observedUsage = observedContext?.entries.get(m.id) || null;
      const ultScore = isTeamTrials
        ? Math.round((observedUsage?.percent || 0) * 0.65 + (ultMatch?.recommendInherited ? 12 : 0))
        : ultMatch ? Math.round(ultMatch.metaScore * 0.25) : 0;
      const ownSourceBonus = p.source !== 'friend' ? 5 : 0;
      const gpAffinityBonus = Math.min(35, Math.round(lineageAffinity.grandparentBonus * 0.22));

      const matchScore = Math.round(
        blueScore +
          pinkScore +
          whiteScore +
          ultScore +
          aff2 * 0.85 +
          gpAffinityBonus +
          uniqueStars * 2 +
          ownSourceBonus
      );

      const legacyOrigin = lineage.activeGrandparents
        .map((gp) => {
          const gpMaster = umaById.get(gp.umaId);
          return gpMaster
            ? {
                ...gp,
                whiteSparks: normalizeWhiteSparksList(gp.whiteSparks, 24, 3),
                uma: gpMaster,
              }
            : null;
        })
        .filter(Boolean);

      return {
        id: p.id,
        uma: m,
        umaId: m.id,
        umaMoeId: getUmaMoeCharacterId(m),
        umaMoeBaseId: baseId,
        source: p.source === 'friend' ? 'friend' : 'owned',
        blueStat: lineage.primaryBlueStat,
        blueStars: lineage.totalBlueStars,
        blueBreakdown,
        blueSummaryLabel: lineage.blueSummaryLabel,
        pinkAptitude: lineage.primaryPinkAptitude,
        pinkStars: lineage.totalPinkStars,
        pinkBreakdown,
        pinkSummaryLabel: lineage.pinkSummaryLabel,
        uniqueStars,
        legacyOrigin,
        ownWhiteSparks: lineage.ownWhiteSparks,
        whiteBreakdown: lineage.whiteBreakdown,
        whiteSparks,
        matchedWhiteSparks,
        blueMatchType,
        pinkMatchType,
        note: p.note || '',
        aff2ToTarget: aff2,
        lineageAffinity,
        uniqueSkillName: observedContext?.inheritedNames[m.id] || m.uniqueSkillName || 'Skill Única',
        ...(isTeamTrials ? { observedUsage } : {}),
        hasRecommendedUlt: Boolean(isTeamTrials ? ultMatch?.recommendInherited : ultMatch),
        matchScore,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      if (b.aff2ToTarget !== a.aff2ToTarget) return b.aff2ToTarget - a.aff2ToTarget;
      return b.blueStars - a.blueStars;
    });

  const savedParentsMatch = allSavedParentsMatch.slice(0, 8);
  const bestSavedByUmaName = new Map();
  savedParentsMatch.forEach((sp) => {
    if (!bestSavedByUmaName.has(sp.uma.name)) {
      bestSavedByUmaName.set(sp.uma.name, sp);
    }
  });

  const bestSavedByUmaId = new Map();
  allSavedParentsMatch.forEach((sp) => {
    const previous = bestSavedByUmaId.get(sp.umaId);
    if (!previous || (previous.source === 'friend' && sp.source === 'owned')) bestSavedByUmaId.set(sp.umaId, sp);
  });
  const getSavedParent = (u) => (isTeamTrials ? bestSavedByUmaId.get(u.umaId) : bestSavedByUmaName.get(u.umaName)) || null;
  const hasOwnParent = (u) => u.ownedByUser || getSavedParent(u)?.source === 'owned';

  const inheritedUltimates = [];
  const usedUltNames = new Set();
  scoredUltimates.forEach((u) => {
    if ((!isTeamTrials || u.recommendInherited) && !usedUltNames.has(u.umaName) && inheritedUltimates.length < 6) {
      usedUltNames.add(u.umaName);
      inheritedUltimates.push(u);
    }
  });

  const primaryParents = [];
  const pickedParentNames = new Set([uma.name]);
  const ownedTopUlt = inheritedUltimates.find(hasOwnParent);
  let topUltimatesOrdered = ownedTopUlt
    ? [ownedTopUlt, ...inheritedUltimates.filter((u) => u.umaId !== ownedTopUlt.umaId)]
    : inheritedUltimates;
  if (isTeamTrials) {
    // Keep the most observed parent; reserve the second slot for a different
    // owned lineage when needed (only one parent can be borrowed in a career).
    const first = scoredUltimates[0];
    const other = scoredUltimates.filter((u) => u.umaName !== first?.umaName);
    const second = first && !hasOwnParent(first) ? other.find(hasOwnParent) || other[0] : other[0];
    topUltimatesOrdered = [first, second].filter(Boolean);
  }

  topUltimatesOrdered.forEach((ult) => {
    if (primaryParents.length >= 2 || pickedParentNames.has(ult.umaName)) return;
    pickedParentNames.add(ult.umaName);
    const foundSavedParent = getSavedParent(ult);
    const savedParent = isTeamTrials && ult.ownedByUser && foundSavedParent?.source === 'friend' ? null : foundSavedParent;
    const isOwnedOrSavedOwn = ult.ownedByUser || savedParent?.source === 'owned';
    const isSlot1 = primaryParents.length === 0;
    primaryParents.push({
      slotLabel: isSlot1
        ? isOwnedOrSavedOwn
          ? 'Parent 1 (Seu Inventário)'
          : savedParent
            ? 'Parent 1 (Salvo p/ Empréstimo)'
            : isTeamTrials && ult.recommendationSource !== 'observed'
              ? 'Parent 1 (Empréstimo / Referência)'
              : 'Parent 1 (Empréstimo / Meta)'
        : isOwnedOrSavedOwn
          ? 'Parent 2 (Seu Inventário)'
          : savedParent
            ? 'Parent 2 (Salvo p/ Empréstimo)'
            : isTeamTrials && ult.recommendationSource !== 'observed'
              ? 'Parent 2 (Empréstimo / Referência)'
              : 'Parent 2 (Empréstimo / Meta)',
      uma: ult.umaMaster,
      umaId: ult.umaId,
      umaMoeId: ult.umaMoeId,
      umaMoeBaseId: ult.umaMoeBaseId,
      uniqueSparkId: ult.uniqueSparkId,
      aff2ToTarget: ult.aff2ToTarget,
      priority: ult.priority,
      owned: isOwnedOrSavedOwn,
      savedParent,
      ownedInstance: ult.ownedInstance,
      uniqueSkillName: ult.uniqueSkillName,
      ...(isTeamTrials ? { observedUsage: ult.observedUsage || null, recommendationSource: ult.recommendationSource, recommendInherited: ult.recommendInherited } : {}),
      roleLabel: ult.role,
      sparksToCarry: `${blueSparkPlan.starsLayout} • ${
        pinkSparkPlan.hasUrgentFix
          ? pinkSparkPlan.items.find((i) => i.urgent)?.target || distance
          : DISTANCE_LABELS[distance] || distance
      } Pink`,
      reason: ult.reason,
      umaMoeSearchUrl: ult.umaMoeSearchUrl,
      umaMoeBroadUrl: ult.umaMoeBroadUrl,
    });
  });

  const pairAffinity = scoreUmaMoeParentPair(
    uma,
    primaryParents[0]?.uma || null,
    primaryParents[1]?.uma || null
  );
  if (primaryParents[0] && primaryParents[1]) {
    primaryParents[0].aff2WithPartner = pairAffinity.p1ToP2;
    primaryParents[1].aff2WithPartner = pairAffinity.p1ToP2;
  }

  const alternativeParents = (isTeamTrials ? scoredUltimates.slice(0, 10) : inheritedUltimates).filter(
    (u) => !pickedParentNames.has(u.umaName)
  );

  const ownedBackupParents = (ownedUmas || [])
    .map((ou) => {
      const m = umaById.get(ou.umaId);
      if (!m || pickedParentNames.has(m.name)) return null;
      const baseId = getUmaMoeBaseId(m);
      if (targetUmaMoeBaseId && baseId === targetUmaMoeBaseId) return null;
      const sVal = APTITUDE_RANK_VALUE[m.surfaceAptitude?.[surface]] || 5;
      const dVal = APTITUDE_RANK_VALUE[m.distanceAptitude?.[distance]] || 5;
      const stVal = APTITUDE_RANK_VALUE[m.styleAptitude?.[style]] || 5;
      const aff2 = getUmaMoePairAffinity(uma, m);
      const aptitudeFit = Math.round(dVal * 0.42 + sVal * 0.33 + stVal * 0.25);
      const umaMoeId = getUmaMoeCharacterId(m);
      const observedUsage = observedContext?.entries.get(m.id) || null;
      return {
        uma: m,
        umaId: m.id,
        umaMoeId,
        umaMoeBaseId: baseId,
        uniqueSparkId: getUmaMoeUniqueFactorId(m),
        instance: ou,
        aff2ToTarget: aff2,
        affinityScore: aptitudeFit,
        combinedRank: aff2 * 2 + aptitudeFit * 0.5 + (isTeamTrials ? (observedUsage?.percent || 0) * 1.5 : 0),
        uniqueSkillName: observedUsage?.inheritedSkillName || m.uniqueSkillName || 'Skill Única',
        ...(isTeamTrials ? { observedUsage } : {}),
        umaMoeSearchUrl: buildUmaMoeDatabaseUrl({
          targetUmaId: targetUmaMoeId,
          mainParentId: umaMoeId,
          blueSparks: blueFilter,
          pinkSparks: pinkSparkPlan.hasUrgentFix ? pinkFilter : [],
          optionalWhiteFactorIds: optionalWhiteIds,
        }),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.combinedRank - a.combinedRank)
    .slice(0, 4);

  const topParentIdsForSearch = (isTeamTrials ? scoredUltimates : inheritedUltimates)
    .slice(0, 4)
    .map((u) => u.umaMoeId)
    .filter(Boolean);

  const combinedDatabaseUrl = buildUmaMoeDatabaseUrl({
    targetUmaId: targetUmaMoeId,
    includeMainParentIds: topParentIdsForSearch,
    blueSparks: blueFilter,
    pinkSparks: pinkFilter,
    optionalWhiteFactorIds: optionalWhiteIds,
  });

  const combinedWithRentalUrl = rentalCardMoeId
    ? buildUmaMoeDatabaseUrl({
        targetUmaId: targetUmaMoeId,
        includeMainParentIds: topParentIdsForSearch,
        blueSparks: blueFilter,
        pinkSparks: pinkSparkPlan.hasUrgentFix ? pinkFilter : [],
        optionalWhiteFactorIds: optionalWhiteIds,
        supportCardId: rentalCardMoeId,
      })
    : null;

  const parentMeta = observedContext ? { ...observedContext.metadata } : null;
  if (parentMeta && primaryParents.length > 1 && primaryParents.every((p) => !p.owned)) {
    parentMeta.borrowWarning = 'As duas referências não estão no seu inventário. Só um Parent pode ser emprestado por carreira: escolha um e use uma alternativa própria ou prepare outro Parent.';
  }
  const inheritedForGuide = isTeamTrials ? [
    ...inheritedUltimates.filter((u) => primaryParents.some((p) => p.umaId === u.umaId)),
    ...inheritedUltimates.filter((u) => !primaryParents.some((p) => p.umaId === u.umaId)),
  ] : inheritedUltimates;

  return {
    targetUmaId: uma.id,
    targetUmaMoeId,
    targetUmaMoeBaseId,
    goalMode,
    blueSparkPlan,
    pinkSparkPlan,
    whiteSparkPlan,
    parents: primaryParents,
    alternativeParents,
    ownedBackupParents,
    savedParentsMatch,
    inheritedUltimates: inheritedForGuide.slice(0, 4),
    ...(isTeamTrials ? { parentMeta } : {}),
    pairAffinity,
    rentalCardName: rentalCardMaster?.name || null,
    rentalCardMoeId,
    combinedDatabaseUrl,
    combinedWithRentalUrl,
    lineagePlannerUrl: UMA_MOE_LINEAGE_PLANNER_URL,
  };
}

export function buildBuildParentRecommendations(params) {
  return buildCoreParentRecommendations(params);
}
