import React, { useState, useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import metaWeights from '../data/meta_weights.json';
import { getRatioPresetsForScenario } from '../data/deckRatios';
import { recommendSkillsForBuild } from '../engine/SkillRecommender';
import { buildSimulatorSkillPlan } from '../engine/skills/purchasePlan';
import { cardConflictsWithUsedChars, getUmaCharacterKey } from '../engine/cardScoring';
import { resolveTeamTrialsDeckMeta } from '../engine/teamTrialsDeckMeta';
import bundledDeckSnapshot from '../data/team_trials_deck_usage.json';
import bundledCareerSnapshot from '../data/community_support_usage.json';
import { resolveCareerUsagePrior } from '../engine/careerUsagePrior';
import { findExplicitMetaEntry } from '../engine/metaCompare';
import { scoreDeckComponents, deckCardAdjustment } from '../engine/deckScore';
import { computeTargetStatsForBuild } from '../engine/deckBuilder';
import UmaMoeParentsPanel from './UmaMoeParentsPanel';
import { Panel, Button, SakuraPetals, Tabs } from './ui';
import BuildConfigSidebar from './build/BuildConfigSidebar';
import BuildHeroSummary from './build/BuildHeroSummary';
import BuildDeckWorkspace from './build/BuildDeckWorkspace';
import BuildSkillsWorkspace from './build/BuildSkillsWorkspace';
import BuildUmaWorkspace from './build/BuildUmaWorkspace';
import ParentTrainingPanel from './build/ParentTrainingPanel';
import { parentTargetStats, resolveParentGoal } from '../engine/parentTraining';

const EMPTY_SLOTS = {};

const VERDICT_STYLES = {
  excellent: {
    box: 'build-theme-note',
    badge: 'rounded-chip border editorial-badge',
    text: 'text-turf editorial-accent',
    label: 'EXCELENTE',
  },
  good: {
    box: 'build-theme-note',
    badge: 'rounded-chip border editorial-badge',
    text: 'text-sky',
    label: 'BOA',
  },
  caution: {
    box: 'build-theme-note build-tone-gold',
    badge: 'rounded-chip border build-tone-chip text-gold-text',
    text: 'text-gold-text',
    label: 'ATENÇÃO',
  },
  bad: {
    box: 'build-theme-note build-tone-pink',
    badge: 'rounded-chip border build-tone-chip text-sakura',
    text: 'text-sakura',
    label: 'NÃO RECOMENDADA',
  },
};

export default function BuildTab({
  repo,
  engine,
  analyzeUmaForRace,
  ownedUmas,
  ownedCards,
  ownedParents = [],
  allMasterUmas,
  allScenarios,
  buildParams: inputBuildParams,
  setBuildParams,
  buildDetailTab,
  setBuildDetailTab,
  selectedDeckIndex,
  setSelectedDeckIndex,
  skillRoleFilter,
  setSkillRoleFilter,
  handleSelectBuildUma,
}) {
  // A previously opened local build may still have the retired objective cached.
  const buildParams = inputBuildParams.goalMode === 'champions_meeting' ? { ...inputBuildParams, goalMode: 'career' } : inputBuildParams;
  const [expandedSwapSlot, setExpandedSwapSlot] = useState(null);

  const ownedUmaMap = useMemo(() => new Map(ownedUmas.map((u) => [u.umaId, u])), [ownedUmas]);
  const dropdownPool = useMemo(
    () =>
      buildParams.sourceMode === 'all' || ownedUmas.length === 0
        ? allMasterUmas.map(
            (u) =>
              ownedUmaMap.get(u.id) || {
                umaId: u.id,
                starUnlock: u.baseRarity || 3,
                potentialLevel: 5,
              }
          )
        : ownedUmas,
    [buildParams.sourceMode, ownedUmas, allMasterUmas, ownedUmaMap]
  );

  const activeUmaId = dropdownPool.some((u) => u.umaId === buildParams.umaId)
    ? buildParams.umaId
    : dropdownPool[0]?.umaId;
  const targetMaster = repo.getUma(activeUmaId);
  const targetOwned = ownedUmaMap.get(activeUmaId);
  const effectiveInstance = useMemo(
    () =>
      targetOwned || {
        umaId: activeUmaId,
        starUnlock: targetMaster?.baseRarity || 3,
        potentialLevel: 5,
      },
    [targetOwned, activeUmaId, targetMaster?.baseRarity]
  );

  const effectiveInventory = useMemo(
    () => ({
      ownedUmas: targetOwned ? ownedUmas : [...ownedUmas, effectiveInstance],
      ownedCards,
      ownedParents,
    }),
    [targetOwned, ownedUmas, effectiveInstance, ownedCards, ownedParents]
  );

  const strategyDefs = useMemo(
    () => [
      { id: 'FrontRunner', label: 'Front Runner', jp: 'Nigiri' },
      { id: 'PaceChaser', label: 'Pace Chaser', jp: 'Senko' },
      { id: 'LateBloomer', label: 'Late Surger', jp: 'Sashi' },
      { id: 'EndRunner', label: 'End Closer', jp: 'Oikomi' },
    ],
    []
  );

  const parentGoal = useMemo(() => resolveParentGoal({
    goalMode: buildParams.goalMode, distance: buildParams.distance, style: buildParams.style, surface: buildParams.surface,
    parentDistance: buildParams.parentDistance, parentStyle: buildParams.parentStyle, parentSurface: buildParams.parentSurface,
    parentSkillGoals: buildParams.parentSkillGoals,
  }), [buildParams.goalMode, buildParams.distance, buildParams.style, buildParams.surface, buildParams.parentDistance, buildParams.parentStyle, buildParams.parentSurface, buildParams.parentSkillGoals]);

  const activeReport =
    strategyDefs.find((s) => s.id === buildParams.style) || strategyDefs[0] || null;

  const normalizedDetailTab =
    buildDetailTab === 'skills' ||
    buildDetailTab === 'parents' ||
    buildDetailTab === 'uma'
      ? buildDetailTab
      : 'deck';

  const activeAnalysis = useMemo(
    () =>
      targetMaster
        ? analyzeUmaForRace({
            uma: targetMaster,
            umaInstance: effectiveInstance,
            surface: buildParams.surface,
            distance: buildParams.distance,
            style: buildParams.style,
          })
        : null,
    [
      targetMaster,
      analyzeUmaForRace,
      effectiveInstance,
      buildParams.surface,
      buildParams.distance,
      buildParams.style,
    ]
  );

  const observedDeckSnapshot = repo.getDataSnapshot?.('teamTrialsDeckUsage', bundledDeckSnapshot) || bundledDeckSnapshot;
  const careerUsageSnapshot = repo.getDataSnapshot?.('communitySupportUsage', bundledCareerSnapshot) || bundledCareerSnapshot;
  const metaDeckSnapshot = repo.getDataSnapshot?.('metaDecks') || null;

  const activeBuildBundle = useMemo(
    () =>
      targetMaster && activeUmaId
        ? engine.generateBestDecks(
            effectiveInventory,
            activeUmaId,
            buildParams.scenarioId,
            buildParams.distance,
            buildParams.style,
            buildParams.surface,
            buildParams.goalMode || 'career',
            { preferCurated: true, observedTeamTrials: true, observedDeckSnapshot, observedCareer: true, careerUsageSnapshot, metaDeckSnapshot, parentFocusStat: buildParams.parentFocusStat, parentGoal }
          )
        : null,
    [
      targetMaster,
      activeUmaId,
      engine,
      effectiveInventory,
      buildParams.scenarioId,
      buildParams.distance,
      buildParams.style,
      buildParams.surface,
      buildParams.goalMode,
      observedDeckSnapshot, careerUsageSnapshot, metaDeckSnapshot,
      buildParams.parentFocusStat,
      parentGoal,
    ]
  );

  // Only compute all 4 strategy decks when the Diagnóstico da Uma sub-tab is open (B1)
  const strategyReports = useMemo(() => {
    if (!targetMaster || normalizedDetailTab !== 'uma') return [];
    return strategyDefs.map((st) => {
      if (st.id === buildParams.style && activeAnalysis && activeBuildBundle) {
        return {
          ...st,
          styleRank: targetMaster.styleAptitude?.[st.id] || 'G',
          analysis: activeAnalysis,
          buildBundle: activeBuildBundle,
          primaryDeck: activeBuildBundle.primaryDeck,
        };
      }
      const analysis = analyzeUmaForRace({
        uma: targetMaster,
        umaInstance: effectiveInstance,
        surface: buildParams.surface,
        distance: buildParams.distance,
        style: st.id,
      });
      const buildBundle = engine.generateBestDecks(
        effectiveInventory,
        activeUmaId,
        buildParams.scenarioId,
        buildParams.distance,
        st.id,
        buildParams.surface,
        buildParams.goalMode || 'career',
        { preferCurated: true, observedTeamTrials: true, observedDeckSnapshot, observedCareer: true, careerUsageSnapshot, metaDeckSnapshot, parentFocusStat: buildParams.parentFocusStat, parentGoal }
      );
      return {
        ...st,
        styleRank: targetMaster.styleAptitude?.[st.id] || 'G',
        analysis,
        buildBundle,
        primaryDeck: buildBundle.primaryDeck,
      };
    });
  }, [
    targetMaster,
    normalizedDetailTab,
    observedDeckSnapshot, careerUsageSnapshot, metaDeckSnapshot,
    strategyDefs,
    buildParams.style,
    buildParams.surface,
    buildParams.distance,
    buildParams.scenarioId,
    buildParams.goalMode,
    buildParams.parentFocusStat,
      parentGoal,
    activeAnalysis,
    activeBuildBundle,
    analyzeUmaForRace,
    effectiveInstance,
    engine,
    effectiveInventory,
    activeUmaId,
  ]);

  const decks = activeBuildBundle?.decks || [];
  const activeDeck = decks[selectedDeckIndex] || decks[0] || null;
  const activeScenario = repo.getScenario(buildParams.scenarioId);
  const scenarioLinkMaster = activeScenario?.linkCardId
    ? repo.getSupportCard(activeScenario.linkCardId)
    : null;
  const metaReferenceDeck = useMemo(
    () =>
      targetMaster && activeUmaId
        ? engine.generateMetaReferenceDeck(
            activeUmaId,
            buildParams.scenarioId,
            buildParams.distance,
            buildParams.style,
            buildParams.surface,
            buildParams.goalMode || 'career',
            ownedCards,
            { umaInstance: effectiveInstance, preferCurated: true, observedTeamTrials: true, observedDeckSnapshot, observedCareer: true, careerUsageSnapshot, metaDeckSnapshot, parentFocusStat: buildParams.parentFocusStat, parentGoal }
          )
        : null,
    [
      targetMaster,
      activeUmaId,
      engine,
      buildParams.scenarioId,
      buildParams.distance,
      buildParams.style,
      buildParams.surface,
      buildParams.goalMode,
      observedDeckSnapshot, careerUsageSnapshot, metaDeckSnapshot,
      buildParams.parentFocusStat,
      parentGoal,
      ownedCards,
      effectiveInstance,
    ]
  );

  const buildContextKey = `${activeUmaId || ''}|${buildParams.scenarioId}|${buildParams.surface}|${buildParams.distance}|${buildParams.style}|${buildParams.goalMode || 'career'}|${buildParams.goalMode === 'parents' ? buildParams.parentFocusStat || 'Power' : ''}|${parentGoal ? JSON.stringify(parentGoal) : ''}`;
  const [workspaceState, setWorkspaceState] = useState({
    key: '',
    mode: 'empty',
    revealedOptions: [],
    selectedPresetId: null,
    manualSlots: {},
  });
  const activeWorkspace =
    workspaceState.key === buildContextKey
      ? workspaceState
      : {
          key: buildContextKey,
          mode: parentGoal ? 'recommended' : 'empty',
          revealedOptions: [],
          selectedPresetId: null,
          manualSlots: {},
        };
  const isManualMode = activeWorkspace.mode !== 'recommended';
  const selectedPresetId = activeWorkspace.selectedPresetId || null;
  const deckContextKey = `${buildContextKey}|${selectedPresetId || selectedDeckIndex}`;
  const scenarioRatioPresets = useMemo(
    () => getRatioPresetsForScenario(buildParams.scenarioId),
    [buildParams.scenarioId]
  );
  const selectedRatioPreset = useMemo(
    () => scenarioRatioPresets.find((p) => p.id === selectedPresetId) || null,
    [scenarioRatioPresets, selectedPresetId]
  );

  const explicitMetaGuideEntry = useMemo(() => {
    const context = { scenarioId: buildParams.scenarioId, distance: buildParams.distance,
      style: buildParams.style, surface: buildParams.surface, goalMode: buildParams.goalMode || 'career', umaId: activeUmaId, source: metaDeckSnapshot };
    if (context.goalMode === 'team_trials') return resolveTeamTrialsDeckMeta(context, observedDeckSnapshot);
    if (context.goalMode === 'career') {
      const prior = resolveCareerUsagePrior(context, careerUsageSnapshot);
      const editorial = findExplicitMetaEntry({ ...context, exactContext: true });
      return prior ? { ...prior, ratio: editorial?.ratio || null } : editorial ? { ratio: editorial.ratio } : null;
    }
    return findExplicitMetaEntry(context);
  }, [buildParams.scenarioId, buildParams.distance, buildParams.style, buildParams.surface, buildParams.goalMode,
    activeUmaId, observedDeckSnapshot, careerUsageSnapshot, metaDeckSnapshot]);

  const scoreTargetStamina = activeScenario ? computeTargetStatsForBuild({
    scenario: activeScenario, distance: buildParams.distance, style: buildParams.style,
    goalMode: buildParams.goalMode || 'career', parentFocusStat: buildParams.parentFocusStat,
  }).Stamina : undefined;

  const customPresetDeck = useMemo(() => {
    if (!selectedRatioPreset || !targetMaster || !activeScenario) return null;
    const scoredUserCards = (ownedCards || [])
      .map((oc) => {
        const m = repo.getSupportCard(oc.cardId);
        if (!m) return null;
        return engine.scoreCardForBuild(oc, m, {
          distance: buildParams.distance,
          style: buildParams.style,
          surface: buildParams.surface,
          uma: targetMaster,
          goalMode: buildParams.goalMode || 'career',
          parentGoal,
          scenarioId: buildParams.scenarioId,
          targetStamina: scoreTargetStamina,
        });
      })
      .filter(Boolean);
    return engine.assembleDeckFromStrategy({
      id: selectedRatioPreset.id,
      title: `Estrutura ${selectedRatioPreset.label}`,
      badge: selectedRatioPreset.tag,
      description: `Build montada com a proporção ${selectedRatioPreset.label} para ${activeScenario.name}.`,
      scoredUserCards,
      ratio: selectedRatioPreset.ratio,
      scenario: activeScenario,
      uma: targetMaster,
      umaInstance: effectiveInstance,
      distance: buildParams.distance,
      style: buildParams.style,
      surface: buildParams.surface,
      rentalMode: selectedRatioPreset.rentalMode || 'auto',
      prioritizeSkills: false,
      inventory: effectiveInventory,
      goalMode: buildParams.goalMode || 'career',
      parentGoal,
      searchOverrides: { maxRatioFlexDelta: 0 },
      searchContext: buildParams.goalMode === 'parents' ? { targetStats: parentTargetStats(activeScenario, buildParams.distance, buildParams.parentFocusStat) } : null,
      metaGuideEntry: explicitMetaGuideEntry,
    });
  }, [
    selectedRatioPreset,
    buildParams.parentFocusStat,
      parentGoal,
    targetMaster,
    activeScenario,
    ownedCards,
    repo,
    engine,
    buildParams.distance,
    buildParams.style,
    buildParams.surface,
    buildParams.goalMode,
    buildParams.scenarioId,
    effectiveInstance,
    effectiveInventory,
    explicitMetaGuideEntry,
    scoreTargetStamina,
  ]);

  const effectiveActiveDeck = customPresetDeck || activeDeck;

  const [slotOverrideState, setSlotOverrideState] = useState({ key: '', slots: {} });
  const activeSlotOverrides =
    slotOverrideState.key === deckContextKey ? slotOverrideState.slots : EMPTY_SLOTS;
  const hasSlotOverrides = isManualMode
    ? Object.keys(activeWorkspace.manualSlots).length > 0
    : Object.keys(activeSlotOverrides).length > 0;

  const allUsableOwnedCards = useMemo(() => {
    if (!targetMaster) return [];
    const umaKey = getUmaCharacterKey(targetMaster);
    const umaCharSet = new Set(umaKey ? [umaKey] : []);
    return (ownedCards || [])
      .map((oc) => {
        const m = repo.getSupportCard(oc.cardId);
        if (!m || cardConflictsWithUsedChars(m, umaCharSet)) return null;
        const sc = engine.scoreCardForBuild(oc, m, {
          distance: buildParams.distance,
          style: buildParams.style,
          surface: buildParams.surface,
          uma: targetMaster,
          goalMode: buildParams.goalMode || 'career',
          parentGoal,
          scenarioId: buildParams.scenarioId,
          targetStamina: scoreTargetStamina,
        });
        return {
          cardId: sc.instance.cardId,
          uncapLevel: sc.instance.uncapLevel,
          cardLevel: sc.instance.cardLevel,
          inInventory: true,
          trainingScore: sc.trainingScore || 0,
          cardStats: sc.cardStats,
          synergyScore: sc.synergyScore || 0,
          eventAdjustment: sc.eventAdjustment ?? 0,
          aptitudeBonus: sc.aptitudeBonus ?? 0,
          score: sc.score || 0,
          goldTradeoff: sc.goldTradeoff,
          goldSummary: sc.goldSummary,
          matchedHints: (sc.matchedHints || []).map((h) => h.skillName),
          matchedHintDetails: sc.matchedHintDetails || [],
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);
  }, [
    targetMaster,
    ownedCards,
    repo,
    engine,
    buildParams.distance,
    buildParams.style,
    buildParams.surface,
    buildParams.goalMode,
    parentGoal,
    buildParams.scenarioId,
    scoreTargetStamina,
  ]);

  const allUsableRentalCards = useMemo(() => {
    if (!targetMaster) return [];
    const umaKey = getUmaCharacterKey(targetMaster);
    const umaCharSet = new Set(umaKey ? [umaKey] : []);
    const ownedSet = new Set((ownedCards || []).map((c) => c.cardId));
    return repo
      .getAllSupportCards()
      .filter((m) => !cardConflictsWithUsedChars(m, umaCharSet))
      .map((m) => {
        const sc = engine.scoreCardForBuild({ cardId: m.id, uncapLevel: 4 }, m, {
          distance: buildParams.distance,
          style: buildParams.style,
          surface: buildParams.surface,
          uma: targetMaster,
          goalMode: buildParams.goalMode || 'career',
          parentGoal,
          scenarioId: buildParams.scenarioId,
          targetStamina: scoreTargetStamina,
        });
        return {
          cardId: sc.instance.cardId,
          uncapLevel: 4,
          cardLevel: m.rarity === 'SSR' ? 50 : m.rarity === 'SR' ? 45 : 40,
          inInventory: ownedSet.has(m.id),
          trainingScore: sc.trainingScore || 0,
          cardStats: sc.cardStats,
          synergyScore: sc.synergyScore || 0,
          eventAdjustment: sc.eventAdjustment ?? 0,
          aptitudeBonus: sc.aptitudeBonus ?? 0,
          score: sc.score || 0,
          goldTradeoff: sc.goldTradeoff,
          goldSummary: sc.goldSummary,
          matchedHints: (sc.matchedHints || []).map((h) => h.skillName),
          matchedHintDetails: sc.matchedHintDetails || [],
        };
      })
      .sort((a, b) => {
        if (activeScenario?.linkCardId === a.cardId) return -1;
        if (activeScenario?.linkCardId === b.cardId) return 1;
        return b.score - a.score;
      });
  }, [
    targetMaster,
    ownedCards,
    repo,
    engine,
    buildParams.distance,
    buildParams.style,
    buildParams.surface,
    buildParams.goalMode,
    parentGoal,
    buildParams.scenarioId,
    activeScenario?.linkCardId,
    scoreTargetStamina,
  ]);

  const displayedDeck = useMemo(() => {
    if (isManualMode) {
      return [0, 1, 2, 3, 4, 5]
        .map((bayIdx) => {
          const picked = activeWorkspace.manualSlots[bayIdx];
          if (!picked) return null;
          return {
            ...picked,
            isRental: bayIdx === 5,
            isSwapped: false,
            sourceIndex: bayIdx,
            alternatives: bayIdx === 5 ? allUsableRentalCards : allUsableOwnedCards,
          };
        })
        .filter(Boolean);
    }
    return effectiveActiveDeck
      ? (effectiveActiveDeck.recommendedDeck || []).map((origItem, idx) => {
          const overrideAlt = activeSlotOverrides[idx];
          const baseItem = overrideAlt
            ? {
                ...origItem,
                ...overrideAlt,
                isRental: origItem.isRental,
                isSwapped: true,
                originalCardId: origItem.cardId,
                originalTrainingScore: origItem.trainingScore,
                alternatives: origItem.alternatives || [],
              }
            : origItem;
          return {
            ...baseItem,
            sourceIndex: idx,
          };
        })
      : [];
  }, [
    isManualMode,
    activeWorkspace.manualSlots,
    allUsableOwnedCards,
    allUsableRentalCards,
    effectiveActiveDeck,
    activeSlotOverrides,
  ]);

  const sixDeckSlots = isManualMode
    ? Array.from({ length: 6 }, (_, bayIdx) => {
        const card = displayedDeck.find((c) => c.sourceIndex === bayIdx);
        return card
          ? { ...card, bayNumber: bayIdx + 1, isEmpty: false }
          : {
              isEmpty: true,
              isRental: bayIdx === 5,
              bayNumber: bayIdx + 1,
              sourceIndex: bayIdx,
            };
      })
    : (() => {
        const ownedDisplayedCards = displayedDeck.filter((c) => !c.isRental);
        const rentalDisplayedCard = displayedDeck.find((c) => c.isRental) || null;
        return [
          ...Array.from({ length: 5 }, (_, slotIdx) => {
            const card = ownedDisplayedCards[slotIdx];
            return card
              ? { ...card, bayNumber: slotIdx + 1, isEmpty: false }
              : {
                  isEmpty: true,
                  isRental: false,
                  bayNumber: slotIdx + 1,
                  sourceIndex: -(slotIdx + 1),
                };
          }),
          rentalDisplayedCard
            ? { ...rentalDisplayedCard, bayNumber: 6, isEmpty: false }
            : { isEmpty: true, isRental: true, bayNumber: 6, sourceIndex: -6 },
        ];
      })();

  const activeHarmony = useMemo(
    () =>
      (hasSlotOverrides || isManualMode) && targetMaster && activeScenario
        ? displayedDeck.length > 0
          ? engine.analyzeDeckHarmony({
              uma: targetMaster,
              umaInstance: effectiveInstance,
              scenario: activeScenario,
              deckCards: displayedDeck.map((c) => ({
                ...c,
                master: repo.getSupportCard(c.cardId),
              })),
              distance: buildParams.distance,
              style: buildParams.style,
              surface: buildParams.surface,
              goalMode: buildParams.goalMode || 'career',
              targetStamina: scoreTargetStamina,
            })
          : null
        : effectiveActiveDeck?.harmonySummary || null,
    [
      hasSlotOverrides,
      isManualMode,
      targetMaster,
      activeScenario,
      engine,
      effectiveInstance,
      displayedDeck,
      repo,
      buildParams.distance,
      buildParams.style,
      buildParams.surface,
      buildParams.goalMode,
      effectiveActiveDeck,
      scoreTargetStamina,
    ]
  );

  const skillHarmony = useMemo(() => {
    if (normalizedDetailTab !== 'skills' || !parentGoal || !targetMaster || !activeScenario) return activeHarmony;
    return engine.analyzeDeckHarmony({
      uma: targetMaster, umaInstance: effectiveInstance, scenario: activeScenario,
      deckCards: displayedDeck.map(c => ({ ...c, master: repo.getSupportCard(c.cardId) })),
      distance: parentGoal.distance, style: parentGoal.style, surface: parentGoal.surface,
      goalMode: 'parents',
    });
  }, [normalizedDetailTab, parentGoal, targetMaster, activeScenario, engine, effectiveInstance, displayedDeck, repo, activeHarmony]);

  const displayedPortfolio = isManualMode
    ? activeHarmony?.portfolio || null
    : activeHarmony?.portfolio || effectiveActiveDeck?.portfolio || null;
  const displayedTotalTraining = displayedDeck.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
  const displayedTotalSynergy = displayedDeck.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
  const synergyDeckWeight = metaWeights.deckSearch?.synergyDeckWeight ?? 0.9;
  const linkBonusMap = metaWeights.deckSearch?.scenarioLinkDeckBonusByScenario || {};
  const displayedLinkBonus =
    hasSlotOverrides || isManualMode
      ? activeScenario?.linkCardId &&
        displayedDeck.some((c) => c.cardId === activeScenario.linkCardId)
        ? Number(linkBonusMap[activeScenario.id] ?? linkBonusMap.default ?? 120)
        : 0
      : Number(
          effectiveActiveDeck?.scenarioLinkBonus ??
            effectiveActiveDeck?.explanation?.breakdown?.scenarioLinkBonus ??
            0
        );
  const displayedDeckScore =
    isManualMode && displayedDeck.length === 0
      ? 0
      : hasSlotOverrides || isManualMode
        ? scoreDeckComponents({
            training: displayedTotalTraining, synergy: displayedTotalSynergy,
            coverage: displayedPortfolio?.netAdjustment, link: displayedLinkBonus,
            adjustment: deckCardAdjustment(displayedDeck), synergyWeight: synergyDeckWeight,
          })
        : effectiveActiveDeck?.deckScore || 0;

  const handleAutoRecommend = () => {
    setWorkspaceState({
      key: buildContextKey,
      mode: 'recommended',
      revealedOptions: decks.map((_, i) => i),
      selectedPresetId: null,
      manualSlots: {},
    });
    setSelectedDeckIndex(0);
    setSlotOverrideState({ key: `${buildContextKey}|0`, slots: {} });
    setExpandedSwapSlot(null);
  };

  const handleSelectRatioPreset = (presetId) => {
    setWorkspaceState({
      key: buildContextKey,
      mode: 'recommended',
      revealedOptions: [],
      selectedPresetId: presetId,
      manualSlots: {},
    });
    setSlotOverrideState({ key: `${buildContextKey}|${presetId}`, slots: {} });
    setExpandedSwapSlot(null);
  };

  const handleClearDeckToEmpty = () => {
    setWorkspaceState({
      key: buildContextKey,
      mode: 'empty',
      revealedOptions: [],
      selectedPresetId: null,
      manualSlots: {},
    });
    setSlotOverrideState({ key: deckContextKey, slots: {} });
    setExpandedSwapSlot(null);
  };

  const handleSwapSlotCard = (slotIndex, altCard) => {
    if (isManualMode) {
      const isRentalBay = slotIndex === 5;
      if (!isRentalBay && altCard?.inInventory === false) return;
      setWorkspaceState((prev) => {
        const baseSlots = prev.key === buildContextKey ? { ...prev.manualSlots } : {};
        baseSlots[slotIndex] = altCard;
        return {
          key: buildContextKey,
          mode: 'empty',
          revealedOptions: prev.key === buildContextKey ? prev.revealedOptions : [],
          selectedPresetId: null,
          manualSlots: baseSlots,
        };
      });
      setExpandedSwapSlot(null);
      return;
    }
    const targetSlot = effectiveActiveDeck?.recommendedDeck?.[slotIndex];
    if (!targetSlot?.isRental && altCard?.inInventory === false) return;
    setSlotOverrideState((prev) => {
      const baseSlots = prev.key === deckContextKey ? { ...prev.slots } : {};
      baseSlots[slotIndex] = altCard;
      return { key: deckContextKey, slots: baseSlots };
    });
    setExpandedSwapSlot(null);
  };

  const handleResetSlotCard = (slotIndex) => {
    if (isManualMode) {
      setWorkspaceState((prev) => {
        if (prev.key !== buildContextKey) return prev;
        const nextSlots = { ...prev.manualSlots };
        delete nextSlots[slotIndex];
        return { ...prev, manualSlots: nextSlots };
      });
      return;
    }
    setSlotOverrideState((prev) => {
      if (prev.key !== deckContextKey) return prev;
      const nextSlots = { ...prev.slots };
      delete nextSlots[slotIndex];
      return { key: deckContextKey, slots: nextSlots };
    });
  };

  const handleResetAllSlots = () => {
    if (isManualMode) {
      handleClearDeckToEmpty();
      return;
    }
    setSlotOverrideState({ key: deckContextKey, slots: {} });
    setExpandedSwapSlot(null);
  };

  const vStyle = activeAnalysis ? VERDICT_STYLES[activeAnalysis.verdict.level] : VERDICT_STYLES.good;

  const allSkills = useMemo(
    () =>
      (hasSlotOverrides || isManualMode) && targetMaster
        ? recommendSkillsForBuild({
            uma: targetMaster,
            umaInstance: effectiveInstance,
            deckCards: displayedDeck.map((c) => ({
              ...c,
              master: repo.getSupportCard(c.cardId),
            })),
            distance: buildParams.distance,
            style: buildParams.style,
            surface: buildParams.surface,
            goalMode: buildParams.goalMode || 'career',
          }).prioritySkills
        : activeDeck?.prioritySkills || [],
    [
      hasSlotOverrides,
      isManualMode,
      targetMaster,
      effectiveInstance,
      displayedDeck,
      repo,
      buildParams.distance,
      buildParams.style,
      buildParams.surface,
      buildParams.goalMode,
      activeDeck,
    ]
  );
  const skillPlan = useMemo(() => {
    if (normalizedDetailTab !== 'skills' || !targetMaster) return null;
    const context = {
      distance: parentGoal?.distance || buildParams.distance, style: parentGoal?.style || buildParams.style, surface: parentGoal?.surface || buildParams.surface,
      parentGoal, goalMode: buildParams.goalMode || 'career', targetStamina: scoreTargetStamina,
    };
    const { prioritySkills } = recommendSkillsForBuild({
      ...context, includeAllCandidates: true, uma: targetMaster, umaInstance: effectiveInstance,
      deckCards: displayedDeck.map((card) => ({ ...card, master: repo.getSupportCard(card.cardId) })),
    });
    return buildSimulatorSkillPlan(prioritySkills, context);
  }, [normalizedDetailTab, targetMaster, buildParams.distance, buildParams.style, buildParams.surface,
    buildParams.goalMode, parentGoal, scoreTargetStamina, effectiveInstance, displayedDeck, repo]);
  const roleTabs = [
    'ALL',
    'Velocidade',
    'Aceleração',
    'Recuperação',
    'Largada / Posição',
    'Passiva (Verde)',
    'Tática / Debuff',
    'Única (Signature)',
  ].filter((role) => role === 'ALL' || (skillPlan?.all || allSkills).some((sk) => sk.role === role));

  const metaComparison = useMemo(() => {
    if (!activeDeck && displayedDeck.length === 0) return null;
    const deckToCompare = hasSlotOverrides || isManualMode
      ? {
          ...activeDeck,
          deckScore: displayedDeckScore,
          recommendedDeck: displayedDeck,
          portfolio: displayedPortfolio,
          prioritySkills: allSkills,
        }
      : activeDeck;
    return engine.compareToMeta(deckToCompare, metaReferenceDeck, {
      umaId: activeUmaId,
      umaInstance: effectiveInstance,
      scenarioId: buildParams.scenarioId,
      distance: buildParams.distance,
      style: buildParams.style,
      surface: buildParams.surface,
      goalMode: buildParams.goalMode || 'career',
      ownedCards,
      fixedReference: true,
      forceAppFallback: metaReferenceDeck?.sourceMode !== 'explicit_meta',
    });
  }, [
    activeDeck,
    hasSlotOverrides,
    isManualMode,
    displayedDeckScore,
    displayedDeck,
    displayedPortfolio,
    allSkills,
    engine,
    metaReferenceDeck,
    activeUmaId,
    effectiveInstance,
    buildParams.scenarioId,
    buildParams.distance,
    buildParams.style,
    buildParams.surface,
    buildParams.goalMode,
    ownedCards,
  ]);

  const isAlreadyBestFit = Boolean(
    activeAnalysis &&
      buildParams.surface === activeAnalysis.verdict.bestFit.surface &&
      buildParams.distance === activeAnalysis.verdict.bestFit.distance &&
      buildParams.style === activeAnalysis.verdict.bestFit.style
  );

  return (
    <div data-scenario={buildParams.scenarioId} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <BuildConfigSidebar
        repo={repo}
        ownedUmas={ownedUmas}
        allMasterUmas={allMasterUmas}
        allScenarios={allScenarios}
        buildParams={buildParams}
        setBuildParams={setBuildParams}
        dropdownPool={dropdownPool}
        activeUmaId={activeUmaId}
        targetMaster={targetMaster}
        targetOwned={targetOwned}
        effectiveInstance={effectiveInstance}
        scenarioLinkMaster={scenarioLinkMaster}
        strategyDefs={strategyDefs}
        activeAnalysis={activeAnalysis}
        isAlreadyBestFit={isAlreadyBestFit}
        handleSelectBuildUma={handleSelectBuildUma}
        setSelectedDeckIndex={setSelectedDeckIndex}
        setExpandedSwapSlot={setExpandedSwapSlot}
      />

      {targetMaster && activeAnalysis && activeDeck ? (
        <div className="lg:col-span-2 min-w-0 space-y-5">
          {buildParams.goalMode === 'parents' && <ParentTrainingPanel buildParams={buildParams} setBuildParams={setBuildParams} setSelectedDeckIndex={setSelectedDeckIndex} targetMaster={targetMaster} effectiveInstance={effectiveInstance} scenario={activeScenario} repo={repo} parentGoal={parentGoal} displayedDeck={displayedDeck} ownedCards={ownedCards} />}
          <BuildHeroSummary
            buildParams={buildParams}
            targetMaster={targetMaster}
            effectiveInstance={effectiveInstance}
            activeAnalysis={activeAnalysis}
            activeReport={activeReport}
            activeDeck={activeDeck}
            activeScenario={activeScenario}
            activeHarmony={activeHarmony}
            displayedPortfolio={displayedPortfolio}
            vStyle={vStyle}
          />

          <Panel
            scenarioId={buildParams.scenarioId}
            accent="scenario"
            className="p-3 sm:p-5 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-ink">
                  {activeReport.label} · {buildParams.distance} ({buildParams.surface})
                </h3>
                <p className="text-xs text-ink-secondary">
                  {activeScenario?.name} ·{' '}
                  {buildParams.goalMode === 'team_trials'
                    ? 'Foco Team Trials (Wit alto & ativação de Gold Skills)'
                    : buildParams.goalMode === 'parents' ? 'Foco Parents (Sparks e afinidade)' : 'Foco Modo Carreira (Atributos + Golds consistentes)'}
                </p>
              </div>

              <Tabs
                ariaLabel="Detalhes da Build"
                value={normalizedDetailTab}
                onChange={setBuildDetailTab}
                className="max-w-full"
                items={[
                  {
                    id: 'deck',
                    label: 'Deck',
                    badge: displayedDeck.length < 6 ? `${displayedDeck.length}/6` : 6,
                  },
                  { id: 'skills', label: buildParams.goalMode === 'parents' ? 'Skills & Sparks' : 'Skills & Golds', badge: allSkills.length },
                  { id: 'parents', label: 'Parents (uma.moe)' },
                  { id: 'uma', label: 'Ficha & Estilos' },
                ]}
              />
            </div>

            {normalizedDetailTab === 'deck' && (
              <BuildDeckWorkspace
                repo={repo}
                buildParams={buildParams}
                targetMaster={targetMaster}
                activeScenario={activeScenario}
                activeBuildBundle={activeBuildBundle}
                decks={decks}
                activeDeck={effectiveActiveDeck}
                selectedDeckIndex={selectedDeckIndex}
                setSelectedDeckIndex={setSelectedDeckIndex}
                sixDeckSlots={sixDeckSlots}
                displayedDeckScore={displayedDeckScore}
                displayedPortfolio={displayedPortfolio}
                hasSlotOverrides={hasSlotOverrides}
                swapRankingContext={{
                  uma: targetMaster,
                  umaInstance: effectiveInstance,
                  distance: buildParams.distance,
                  style: buildParams.style,
                  surface: buildParams.surface,
                  goalMode: buildParams.goalMode || 'career',
                  parentGoal,
                  targetStamina: scoreTargetStamina,
                  linkCardId: activeScenario?.linkCardId,
                  linkBonus: Number(linkBonusMap[activeScenario?.id] ?? linkBonusMap.default ?? 120),
                  metaKeyIds: effectiveActiveDeck?.metaGuideKeyCardIds?.length ? effectiveActiveDeck.metaGuideKeyCardIds : explicitMetaGuideEntry?.keyCardIds || [],
                  metaAltIds: effectiveActiveDeck?.metaGuideAltCardIds?.length ? effectiveActiveDeck.metaGuideAltCardIds : explicitMetaGuideEntry?.alternativeCardIds || [],
                  metaCardBonuses: effectiveActiveDeck?.metaGuideCardBonuses || explicitMetaGuideEntry?.cardBonuses || null,
                  metaKeyBonus: Number(metaWeights.deckSearch?.metaGuidance?.keyCardBonus ?? 28),
                  metaAltBonus: Number(metaWeights.deckSearch?.metaGuidance?.alternativeCardBonus ?? 14),
                  synergyWeight: synergyDeckWeight,
                }}
                expandedSwapSlot={expandedSwapSlot}
                setExpandedSwapSlot={setExpandedSwapSlot}
                handleSwapSlotCard={handleSwapSlotCard}
                handleResetSlotCard={handleResetSlotCard}
                handleResetAllSlots={handleResetAllSlots}
                observedMeta={buildParams.goalMode === 'team_trials' ? explicitMetaGuideEntry : null}
                careerMeta={(buildParams.goalMode || 'career') === 'career' ? explicitMetaGuideEntry : null}
                metaReferenceDeck={metaReferenceDeck}
                metaComparison={metaComparison}
                isManualMode={isManualMode}
                onAutoRecommend={handleAutoRecommend}
                onClearDeckToEmpty={handleClearDeckToEmpty}
                allUsableOwnedCards={allUsableOwnedCards}
                allUsableRentalCards={allUsableRentalCards}
                ratioPresets={scenarioRatioPresets}
                selectedPresetId={selectedPresetId}
                onSelectRatioPreset={handleSelectRatioPreset}
              />
            )}

            {normalizedDetailTab === 'skills' && (
              <BuildSkillsWorkspace
                activeHarmony={skillHarmony}
                roleTabs={roleTabs}
                skillRoleFilter={skillRoleFilter}
                setSkillRoleFilter={setSkillRoleFilter}
                skillPlan={skillPlan}
                goalMode={buildParams.goalMode || 'career'}
              />
            )}

            {normalizedDetailTab === 'parents' && (
              <div className="space-y-4">
                <UmaMoeParentsPanel
                  parentRec={activeDeck.parentRecommendations}
                  targetMaster={targetMaster}
                />
              </div>
            )}

            {normalizedDetailTab === 'uma' && (
              <BuildUmaWorkspace
                buildParams={buildParams}
                repo={repo}
                targetMaster={targetMaster}
                activeScenario={activeScenario}
                setBuildParams={setBuildParams}
                setSelectedDeckIndex={setSelectedDeckIndex}
                setExpandedSwapSlot={setExpandedSwapSlot}
                strategyReports={strategyReports}
                activeAnalysis={activeAnalysis}
                verdictStyles={VERDICT_STYLES}
              />
            )}
          </Panel>
        </div>
      ) : (
        <Panel
          scenarioId={buildParams.scenarioId}
          accent="scenario"
          className="relative overflow-hidden lg:col-span-2 p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[280px]"
        >
          <SakuraPetals />
          <span className="relative z-10 w-12 h-12 rounded-pill bg-scn-accent-bg border border-line flex items-center justify-center text-scn-accent">
            <Sparkles className="w-6 h-6" />
          </span>
          <h3 className="relative z-10 font-display font-extrabold text-lg text-ink">
            Pista pronta para a sua próxima carreira
          </h3>
          <p className="relative z-10 text-sm text-ink-secondary max-w-md leading-relaxed">
            Escolha uma corredora no menu ao lado ou troque para o modo Catálogo para montar as 6 baias do deck, metas de atributos e skills recomendadas.
          </p>
          {buildParams.sourceMode === 'owned' && (
            <div className="relative z-10">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setBuildParams((prev) => ({ ...prev, sourceMode: 'all' }))}
              >
                Explorar Catálogo Completo
              </Button>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
