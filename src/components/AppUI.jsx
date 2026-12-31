import React, {
  Suspense,
  lazy,
  useState,
  useReducer,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from 'react';
import { X, Info, Trophy, CalendarDays } from 'lucide-react';

import {
  analyzeUmaForRace,
  analyzeCardBestSkills,
  compareMetaSkills,
} from '../engine/SkillRecommender';
import { useRepository } from '../hooks/useRepository';
import { createRaceLabSetup, createFreeRaceLabSetup } from '../engine/raceLabSetup';
import { useTheme } from '../hooks/useTheme';
import ThemePicker from './ThemePicker';
import { useArenaOverrides } from '../hooks/useArenaOverrides';
import { useInventory } from '../hooks/useInventory';
import { useTeamTrialsOptimizer } from '../hooks/useTeamTrialsOptimizer';

import {
  InventoryTabIcon,
  BuildSimTabIcon,
  TeamTrialsTabIcon,
  CompareMetaTabIcon,
  ScenarioGuideTabIcon,
  CarotLabsLogo,
} from './GameVisuals';
import { Button, SakuraPetals } from './ui';
import UmaBackgroundShapes from './ui/UmaBackgroundShapes';

const InventoryTab = lazy(() => import('./InventoryTab'));
const BuildTab = lazy(() => import('./BuildTab'));
const ArenaTab = lazy(() => import('./ArenaTab'));
const CompareTab = lazy(() =>
  import('./ComparePriorityTabs').then((m) => ({ default: m.CompareTab }))
);
const ScenarioGuideTab = lazy(() => import('./ScenarioGuideTab'));
const ChampionsMeetingEditionsPanel = lazy(() => import('./ChampionsMeetingEditionsPanel'));
const InfoTab = lazy(() => import('./InfoTab'));
const GlobalTimelineTab = lazy(() => import('./GlobalTimelineTab'));
const InventoryModals = lazy(() => import('./InventoryModals'));

function TabLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-surface border border-line border-t-4 border-t-[var(--panel-trim)] rounded-card shadow-paper p-6 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-48 rounded-chip tracen-track-skeleton border border-line" />
        <span className="text-xs font-mono font-semibold text-ink-muted">
          Preparando pista...
        </span>
      </div>
      <div className="h-24 w-full rounded-control tracen-track-skeleton border border-line" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="h-16 rounded-control tracen-track-skeleton border border-line" />
        <div className="h-16 rounded-control tracen-track-skeleton border border-line" />
        <div className="h-16 rounded-control tracen-track-skeleton border border-line" />
      </div>
    </div>
  );
}

function resolveUpdater(current, updater) {
  return typeof updater === 'function' ? updater(current) : updater;
}

function resolveBestFitTarget(repo, umaId, ownedUmas = []) {
  const fallback = { surface: 'Turf', distance: 'Mile', style: 'FrontRunner' };
  if (!repo || !umaId) return fallback;
  const master = repo.getUma(umaId);
  if (!master) return fallback;
  const ownedInstance = (ownedUmas || []).find((u) => u.umaId === umaId);
  const fit = analyzeUmaForRace({
    uma: master,
    umaInstance: ownedInstance || {
      umaId,
      starUnlock: master.baseRarity || 3,
      potentialLevel: 5,
    },
    surface: fallback.surface,
    distance: fallback.distance,
    style: fallback.style,
  });
  return fit?.verdict?.bestFit || fallback;
}

function createInitialUiState({ repo, ownedUmas, defaultUmaId, defaultCard1 }) {
  const initialUmaId = defaultUmaId || 'uma_100201';
  const requestedTab = new URLSearchParams(window.location.search).get('tab');
  const bestFit = resolveBestFitTarget(repo, initialUmaId, ownedUmas);
  return {
    activeTab: requestedTab === 'simulador' ? 'build' : requestedTab === 'informacoes' ? 'info' : requestedTab === 'calendario' ? 'calendar' : 'inventory',
    guideScenarioId: 'scenario_grandmasters',
    lastPvpTab: 'arena',
    cmGuideRestore: null,
    raceLab: { editionNumber: null, style: 'PaceChaser', revision: 0, draftSlots: null },
    build: {
      params: {
        umaId: initialUmaId,
        scenarioId: 'scenario_grandmasters',
        surface: bestFit.surface,
        distance: bestFit.distance,
        style: bestFit.style,
        sourceMode: 'owned',
        goalMode: 'career',
      },
      detailTab: 'deck',
      selectedDeckIndex: 0,
      skillRoleFilter: 'ALL',
    },
    compare: {
      card1: defaultCard1 || 'card_30028',
      mode: 'how_to_play',
      upgradeFocus: { distance: 'ALL', style: 'ALL' },
      distance: 'ALL',
      style: 'ALL',
      metaRarityFilter: 'ALL',
      metaRoleFilter: 'ALL',
      metaSkillSearch: '',
      skillA: 'Professor of Curvature',
    },
    arena: {
      scenarioId: 'scenario_grandmasters',
      subTab: 'lineup',
      selectedUmaId: null,
      skillDivFilter: 'ALL',
      metaDivKey: null,
    },
  };
}

function uiReducer(state, action) {
  switch (action.type) {
    case 'SET_ROOT': {
      const value = resolveUpdater(state[action.field], action.value);
      if (action.field === 'activeTab' && isPvpTab(value)) return { ...state, activeTab: value, lastPvpTab: value };
      return { ...state, [action.field]: value };
    }
    case 'SET_GROUP_FIELD':
      return {
        ...state,
        [action.group]: {
          ...state[action.group],
          [action.field]: resolveUpdater(state[action.group][action.field], action.value),
        },
      };
    case 'PATCH_GROUP':
      return {
        ...state,
        [action.group]: { ...state[action.group], ...action.payload },
      };
    default:
      return state;
  }
}

const NAV_ITEMS = [
  { id: 'inventory', label: 'Inventário', icon: InventoryTabIcon },
  { id: 'build', label: 'Simulador', icon: BuildSimTabIcon },
  { id: 'arena', label: 'Team Trials', icon: TeamTrialsTabIcon },
  { id: 'champions', label: 'Champions Meeting', icon: Trophy },
  { id: 'calendar', label: 'Calendário', icon: CalendarDays },
  { id: 'compare', label: 'Guias', icon: CompareMetaTabIcon },
  { id: 'scenarios', label: 'Cenários', icon: ScenarioGuideTabIcon },
];

const isPvpTab = (value) => value === 'arena' || value === 'champions';
const MOBILE_NAV_ITEMS = NAV_ITEMS.filter(({ id }) => id !== 'champions')
  .map((item) => item.id === 'arena' ? { ...item, id: 'pvp', label: 'PvP' } : item);

export default function AppUI() {
  const [statusBanner, setStatusBanner] = useState(null);
  const { themeMode, setThemeMode } = useTheme();
  const { repo, engine, isRepoReady, isSyncing, syncStatus, dbMeta, refreshMeta, handleSyncRemote } =
    useRepository({ onStatus: setStatusBanner });
  const {
    arenaStyleOverrides,
    setArenaStyleOverrides,
    handleSetArenaUmaStyle,
    handleApplyAllArenaStyles,
  } = useArenaOverrides({ onStatus: setStatusBanner });

  const uiDispatchRef = useRef(null);
  const handleAfterImport = useCallback(
    (nextUmas) => {
      if (!nextUmas.length || !uiDispatchRef.current) return;
      uiDispatchRef.current({
        type: 'SET_GROUP_FIELD',
        group: 'build',
        field: 'params',
        value: (prev) => {
          if (nextUmas.some((u) => u.umaId === prev.umaId)) return prev;
          const nextId = nextUmas[0].umaId;
          const nextFit = resolveBestFitTarget(repo, nextId, nextUmas);
          return {
            ...prev,
            umaId: nextId,
            surface: nextFit.surface,
            distance: nextFit.distance,
            style: nextFit.style,
          };
        },
      });
    },
    [repo]
  );

  const inventory = useInventory({
    repo,
    isRepoReady,
    arenaStyleOverrides,
    setArenaStyleOverrides,
    refreshMeta,
    onStatus: setStatusBanner,
    onAfterImport: handleAfterImport,
  });

  const [ui, dispatchUi] = useReducer(
    uiReducer,
    {
      repo,
      ownedUmas: inventory.ownedUmas,
      defaultUmaId: inventory.ownedUmas[0]?.umaId,
      defaultCard1: inventory.ownedCards[0]?.cardId,
    },
    createInitialUiState
  );
  useEffect(() => {
    uiDispatchRef.current = dispatchUi;
  }, []);

  const lastMainTabRef = useRef('inventory');
  const arenaDetailRef = useRef(null);
  const syncedInitialFitRef = useRef(false);

  useEffect(() => {
    if (!isRepoReady || syncedInitialFitRef.current) return;
    syncedInitialFitRef.current = true;
    dispatchUi({
      type: 'SET_GROUP_FIELD',
      group: 'build',
      field: 'params',
      value: (prev) => {
        const fit = resolveBestFitTarget(repo, prev.umaId, inventory.ownedUmas);
        if (
          fit.surface === prev.surface &&
          fit.distance === prev.distance &&
          fit.style === prev.style
        ) {
          return prev;
        }
        return {
          ...prev,
          surface: fit.surface,
          distance: fit.distance,
          style: fit.style,
        };
      },
    });
  }, [isRepoReady, repo, inventory.ownedUmas]);

  useEffect(() => {
    if (ui.activeTab !== 'info') {
      lastMainTabRef.current = ui.activeTab;
    }
  }, [ui.activeTab]);

  const setActiveTab = (value) => dispatchUi({ type: 'SET_ROOT', field: 'activeTab', value });
  const openFromGuides = (value) => {
    setActiveTab(value);
    document.getElementById('carotlabs-main')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };
  const setGuideScenarioId = (value) =>
    dispatchUi({ type: 'SET_ROOT', field: 'guideScenarioId', value });
  const setBuildField = (field) => (value) =>
    dispatchUi({ type: 'SET_GROUP_FIELD', group: 'build', field, value });
  const setCompareField = (field) => (value) =>
    dispatchUi({ type: 'SET_GROUP_FIELD', group: 'compare', field, value });
  const setArenaField = (field) => (value) =>
    dispatchUi({ type: 'SET_GROUP_FIELD', group: 'arena', field, value });

  const allMasterUmas = repo.getAllUmas();
  const allMasterCards = repo.getAllSupportCards();
  const allScenarios = repo.getAllScenarios();

  // Only compute heavy Team Trials / Upgrade Guide analyses when their tabs are active (B1)
  const isUpgradeGuideActive =
    ui.activeTab === 'compare' &&
    (ui.compare.mode === 'upgrades' || ui.compare.mode === 'priority');
  const needsArenaData = ui.activeTab === 'arena' || isUpgradeGuideActive;
  const needsUpgradeGuide = isUpgradeGuideActive;

  const handleArenaOptimized = useCallback(
    () => {
      setStatusBanner({
        type: 'success',
        text: `Time do Team Trials otimizado com suas ${inventory.ownedUmas.length} cavalinhas e ${inventory.ownedCards.length} cartas.`,
      });
    },
    [inventory.ownedUmas.length, inventory.ownedCards.length]
  );

  const { arenaTeam, isArenaOptimizing, optimizeNow: runArenaOptimization } =
    useTeamTrialsOptimizer({
      enabled: needsArenaData,
      isRepoReady,
      repo,
      engine,
      ownedUmas: inventory.ownedUmas,
      ownedCards: inventory.ownedCards,
      ownedParents: inventory.ownedParents,
      scenarioId: ui.arena.scenarioId,
      styleOverrides: arenaStyleOverrides,
      onOptimized: handleArenaOptimized,
    });

  const upgradeGuide = useMemo(() => {
    if (!needsUpgradeGuide || (!arenaTeam && isArenaOptimizing)) return null;
    return engine.generateUpgradeGuide(
      { ownedUmas: inventory.ownedUmas, ownedCards: inventory.ownedCards },
      isArenaOptimizing ? null : arenaTeam,
      ui.arena.scenarioId,
      ui.compare.upgradeFocus
    );
  }, [
    needsUpgradeGuide,
    engine,
    inventory.ownedUmas,
    inventory.ownedCards,
    arenaTeam,
    isArenaOptimizing,
    ui.arena.scenarioId,
    ui.compare.upgradeFocus,
  ]);

  const handleSelectBuildUma = (umaId, sourceModeOverride = null, raceContext = null) => {
    const master = repo.getUma(umaId);
    const ownedInstance = inventory.ownedUmas.find((u) => u.umaId === umaId);
    let nextSurface = ui.build.params.surface;
    let nextDistance = ui.build.params.distance;
    let nextStyle = ui.build.params.style;

    if (master) {
      const quickFit = analyzeUmaForRace({
        uma: master,
        umaInstance: ownedInstance || {
          umaId,
          starUnlock: master.baseRarity || 3,
          potentialLevel: 5,
        },
        surface: ui.build.params.surface,
        distance: ui.build.params.distance,
        style: ui.build.params.style,
      });
      if (quickFit?.verdict?.bestFit) {
        nextSurface = quickFit.verdict.bestFit.surface;
        nextDistance = quickFit.verdict.bestFit.distance;
        nextStyle = quickFit.verdict.bestFit.style;
      }
    }

    dispatchUi({
      type: 'PATCH_GROUP',
      group: 'build',
      payload: {
        params: {
          ...ui.build.params,
          umaId,
          surface: raceContext?.surface || nextSurface,
          distance: raceContext?.distance || nextDistance,
          style: raceContext?.style || nextStyle,
          sourceMode: sourceModeOverride || ui.build.params.sourceMode,
        },
        selectedDeckIndex: 0,
        skillRoleFilter: 'ALL',
      },
    });
  };

  if (!isRepoReady) {
    return (
      <div className="min-h-screen uma-app-canvas text-ink flex flex-col font-sans">
        <h1 className="sr-only">CarotLabs — Otimizador de Builds para Uma Musume</h1>
        <header className="sticky top-0 z-40 tracen-track-header">
          <div aria-hidden="true" className="theme-track-line" />
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
            <CarotLabsLogo size="md" />
            <div className="hidden lg:flex items-center gap-2">
              <div className="h-7 w-24 rounded-control tracen-track-skeleton border border-line" />
              <div className="h-7 w-24 rounded-control tracen-track-skeleton border border-line" />
              <div className="h-7 w-24 rounded-control tracen-track-skeleton border border-line" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-9 w-20 rounded-pill tracen-track-skeleton border border-line" />
              <div className="h-9 w-9 rounded-pill tracen-track-skeleton border border-line" />
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
          <div
            role="status"
            aria-live="polite"
            className="bg-surface border border-line border-t-4 border-t-[var(--panel-trim)] rounded-card shadow-paper p-3 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="h-6 w-56 rounded-chip tracen-track-skeleton border border-line" />
              <span className="text-xs font-mono font-bold text-turf">
                Preparando pista...
              </span>
            </div>
            <p className="text-xs font-semibold text-ink-secondary">
              Preparando a base de dados do CarotLabs na pista...
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="h-24 rounded-control tracen-track-skeleton border border-line" />
              <div className="h-24 rounded-control tracen-track-skeleton border border-line" />
              <div className="h-24 rounded-control tracen-track-skeleton border border-line" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen uma-app-canvas text-ink flex flex-col font-sans relative">
      <UmaBackgroundShapes />
      <header className="sticky top-0 z-40 tracen-track-header">
        <div aria-hidden="true" className="theme-track-line" />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 xl:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            aria-label="CarotLabs: voltar ao inventário"
            className="min-h-[40px] flex items-center shrink-0 text-left rounded-control"
          >
            <CarotLabsLogo size="md" />
          </button>

          <nav
            aria-label="Navegação principal"
            className="hidden xl:flex items-center gap-1.5 h-full"
          >
            {NAV_ITEMS.map((tab) => {
              const Icon = tab.icon;
              const active = ui.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`theme-nav-item relative h-full px-1.5 xl:px-3 flex items-center gap-1 xl:gap-2 text-xs xl:text-ui font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? ''
                      : 'text-ink-secondary hover:text-ink hover:bg-subsurface'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? '' : 'text-ink-muted'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {active && (
                    <span className="theme-nav-marker absolute inset-x-0 bottom-0 h-[3px]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemePicker themeMode={themeMode} onSelect={setThemeMode} />

            <button
              type="button"
              onClick={() =>
                setActiveTab((prev) =>
                  prev === 'info' ? lastMainTabRef.current || 'inventory' : 'info'
                )
              }
              aria-label="Informações, Banco e Fontes"
              aria-pressed={ui.activeTab === 'info'}
              title="Informações, Banco e Fontes"
              className={`min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:w-9 sm:h-9 rounded-pill border border-b-[3px] flex items-center justify-center shrink-0 active:translate-y-[1px] active:border-b transition-transform ${
                ui.activeTab === 'info'
                  ? 'bg-turf-solid border-turf-solid text-turf-on'
                  : 'bg-surface border-line-strong text-ink-secondary hover:bg-subsurface hover:text-ink'
              }`}
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="xl:hidden border-t border-line bg-subsurface">
          <nav
            aria-label="Navegação mobile"
            className="px-1.5 py-1.5 grid grid-cols-6 gap-0.5"
          >
            {MOBILE_NAV_ITEMS.map((tab) => {
              const Icon = tab.icon;
              const active = tab.id === 'pvp' ? isPvpTab(ui.activeTab) : ui.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  aria-label={tab.label}
                  onClick={() => setActiveTab(tab.id === 'pvp' ? ui.lastPvpTab : tab.id)}
                  className={`theme-nav-item min-h-[44px] sm:min-h-[40px] px-0 sm:px-2.5 py-1.5 rounded-control text-2xs sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors border-b-[3px] min-w-0 ${
                    active
                      ? ''
                      : 'bg-transparent text-ink-secondary border-transparent hover:text-ink hover:bg-surface'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="max-w-full leading-tight text-center">{tab.id==='calendar' ? 'Agenda' : tab.id==='inventory' ? 'Inventário' : tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main id="carotlabs-main" tabIndex={-1} className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3 py-4 sm:p-6 space-y-5">
        <h1 className="sr-only">CarotLabs — Otimizador de Builds para Uma Musume</h1>
        {statusBanner && (
          <div
            role="status"
            className={`relative overflow-hidden px-4 py-3 rounded-card border border-b-[3px] flex items-center justify-between text-xs font-semibold ${
              statusBanner.type === 'success'
                ? 'build-theme-note editorial-accent'
                : 'build-theme-note build-tone-gold text-gold-text'
            }`}
          >
            {statusBanner.type === 'success' && <SakuraPetals />}
            <span className="relative z-10">{statusBanner.text}</span>
            <div className="relative z-10 flex items-center gap-2 ml-4 shrink-0">
              {statusBanner.canUndo && inventory.deletedBackup && (
                <button
                  type="button"
                  onClick={inventory.handleUndoDelete}
                  className="min-h-[40px] sm:min-h-0 px-3 py-1 rounded-pill bg-surface border border-line-strong text-ink hover:bg-subsurface font-bold"
                >
                  Desfazer
                </button>
              )}
              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={() => setStatusBanner(null)}
                className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-1 rounded-chip hover:bg-surface text-ink-secondary hover:text-ink inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <Suspense fallback={<TabLoadingFallback />}>
          <div key={ui.activeTab} className="tracen-tab-panel">
          {ui.activeTab === 'inventory' && (
          <InventoryTab
            repo={repo}
            engine={engine}
            {...inventory}
            handleSelectBuildUma={handleSelectBuildUma}
            setActiveTab={setActiveTab}
            onOpenScenarioGuide={(scenarioId) => {
              if (scenarioId) setGuideScenarioId(scenarioId);
              setActiveTab('scenarios');
            }}
          />
        )}

        {ui.activeTab === 'build' && (
          <BuildTab
            repo={repo}
            engine={engine}
            analyzeUmaForRace={analyzeUmaForRace}
            ownedUmas={inventory.ownedUmas}
            ownedCards={inventory.ownedCards}
            ownedParents={inventory.ownedParents}
            allMasterUmas={allMasterUmas}
            allScenarios={allScenarios}
            buildParams={ui.build.params}
            setBuildParams={setBuildField('params')}
            buildDetailTab={ui.build.detailTab}
            setBuildDetailTab={setBuildField('detailTab')}
            selectedDeckIndex={ui.build.selectedDeckIndex}
            setSelectedDeckIndex={setBuildField('selectedDeckIndex')}
            skillRoleFilter={ui.build.skillRoleFilter}
            setSkillRoleFilter={setBuildField('skillRoleFilter')}
            handleSelectBuildUma={handleSelectBuildUma}
          />
        )}

        {isPvpTab(ui.activeTab) && (
          <div role="group" aria-label="Modos PvP" className="xl:hidden flex flex-wrap gap-2">
            <Button size="sm" variant="tertiary" className="theme-choice"
              aria-pressed={ui.activeTab === 'arena'} onClick={() => setActiveTab('arena')}>Team Trials</Button>
            <Button size="sm" variant="tertiary" className="theme-choice"
              aria-pressed={ui.activeTab === 'champions'} onClick={() => setActiveTab('champions')}>Champions Meeting</Button>
          </div>
        )}

        {ui.activeTab === 'arena' && (
          <ArenaTab
            repo={repo}
            engine={engine}
            ownedUmas={inventory.ownedUmas}
            ownedCards={inventory.ownedCards}
            allScenarios={allScenarios}
            arenaScenarioId={ui.arena.scenarioId}
            setArenaScenarioId={setArenaField('scenarioId')}
            arenaSubTab={ui.arena.subTab}
            setArenaSubTab={setArenaField('subTab')}
            arenaSelectedUmaId={ui.arena.selectedUmaId}
            setArenaSelectedUmaId={setArenaField('selectedUmaId')}
            arenaSkillDivFilter={ui.arena.skillDivFilter}
            setArenaSkillDivFilter={setArenaField('skillDivFilter')}
            arenaMetaDivKey={ui.arena.metaDivKey}
            setArenaMetaDivKey={setArenaField('metaDivKey')}
            arenaStyleOverrides={arenaStyleOverrides}
            arenaTeam={arenaTeam}
            isArenaOptimizing={isArenaOptimizing}
            arenaDetailRef={arenaDetailRef}
            handleSetArenaUmaStyle={handleSetArenaUmaStyle}
            handleApplyAllArenaStyles={(style) => handleApplyAllArenaStyles(style, inventory.ownedUmas)}
            runArenaOptimization={runArenaOptimization}
            setBuildParams={setBuildField('params')}
            setSelectedDeckIndex={setBuildField('selectedDeckIndex')}
            setActiveTab={setActiveTab}
          />
        )}

        {ui.activeTab === 'compare' && (
          <CompareTab
            repo={repo}
            engine={engine}
            analyzeUmaForRace={analyzeUmaForRace}
            analyzeCardBestSkills={analyzeCardBestSkills}
            compareMetaSkills={compareMetaSkills}
            ownedUmas={inventory.ownedUmas}
            ownedCards={inventory.ownedCards}
            ownedParents={inventory.ownedParents}
            ownedCardIdSet={inventory.ownedCardIdSet}
            allMasterCards={allMasterCards}
            compareCard1={ui.compare.card1}
            setCompareCard1={setCompareField('card1')}
            compareMode={ui.compare.mode}
            setCompareMode={setCompareField('mode')}
            compareDistance={ui.compare.distance}
            setCompareDistance={setCompareField('distance')}
            compareStyle={ui.compare.style}
            setCompareStyle={setCompareField('style')}
            metaRarityFilter={ui.compare.metaRarityFilter}
            setMetaRarityFilter={setCompareField('metaRarityFilter')}
            metaRoleFilter={ui.compare.metaRoleFilter}
            setMetaRoleFilter={setCompareField('metaRoleFilter')}
            metaSkillSearch={ui.compare.metaSkillSearch}
            setMetaSkillSearch={setCompareField('metaSkillSearch')}
            compareSkillA={ui.compare.skillA}
            setCompareSkillA={setCompareField('skillA')}
            upgradeGuide={upgradeGuide}
            upgradeFocus={ui.compare.upgradeFocus}
            setUpgradeFocus={setCompareField('upgradeFocus')}
            onInspectUma={(umaId, raceContext) => {
              handleSelectBuildUma(umaId, 'owned', raceContext);
              openFromGuides('build');
            }}
            onEditCard={(cardInstance) => inventory.openEditCardModal(cardInstance)}
            onOpenAddModal={(type) => inventory.openAddModal(type)}
            onOpenSimulator={() => openFromGuides('build')}
            onOpenTeamTrials={() => openFromGuides('arena')}
            onInspectCardInCompare={(cardId) => {
              dispatchUi({
                type: 'PATCH_GROUP',
                group: 'compare',
                payload: { card1: cardId, mode: 'cards' },
              });
              setActiveTab('compare');
            }}
            onOpenScenarioGuide={(scenarioId) => {
              if (scenarioId) setGuideScenarioId(scenarioId);
              openFromGuides('scenarios');
            }}
            allMasterUmas={allMasterUmas}
            raceLabSetup={{
              ...ui.raceLab,
              onDraftChange: (draftSlots) => dispatchUi({ type: 'SET_GROUP_FIELD', group: 'raceLab', field: 'draftSlots', value: draftSlots }),
            }}
            onChangeRaceEdition={(editionNumber) => dispatchUi({
              type: 'SET_ROOT', field: 'raceLab',
              value: (previous) => createRaceLabSetup(previous, { editionNumber, style: previous.style }),
            })}
            onChangeFreeRace={(courseId, conditions) => dispatchUi({
              type: 'SET_ROOT', field: 'raceLab',
              value: (previous) => createFreeRaceLabSetup(previous, courseId, conditions),
            })}
            onBackToCmEdition={() => {
              dispatchUi({ type: 'SET_ROOT', field: 'cmGuideRestore', value: ui.raceLab.origin });
              openFromGuides('champions');
            }}
            onOpenCmEditions={() => {
              dispatchUi({ type: 'SET_ROOT', field: 'cmGuideRestore', value: null });
              openFromGuides('champions');
            }}
          />
        )}

        {ui.activeTab === 'calendar' && (
          <GlobalTimelineTab repo={repo} onOpenChampions={(editionNumber) => {
            dispatchUi({ type: 'SET_ROOT', field: 'cmGuideRestore', value: editionNumber ? { editionNumber, style:'PaceChaser' } : null });
            openFromGuides('champions');
          }} />
        )}

        {ui.activeTab === 'champions' && (
          <ChampionsMeetingEditionsPanel
            repo={repo}
            allMasterUmas={allMasterUmas}
            ownedUmas={inventory.ownedUmas}
            allMasterCards={allMasterCards}
            ownedCards={inventory.ownedCards}
            ownedParents={inventory.ownedParents}
            restore={ui.cmGuideRestore}
            onOpenCalendar={()=>openFromGuides('calendar')}
            onOpenRaceLab={(request) => {
              dispatchUi({ type: 'SET_ROOT', field: 'raceLab', value: (previous) => createRaceLabSetup(previous, { ...request, origin: true }) });
              dispatchUi({ type: 'PATCH_GROUP', group: 'compare', payload: { mode: 'race_simulator' } });
              openFromGuides('compare');
            }}
            onOpenRules={() => {
              dispatchUi({ type: 'PATCH_GROUP', group: 'compare', payload: { mode: 'champions_meeting' } });
              openFromGuides('compare');
            }}
          />
        )}

        {ui.activeTab === 'scenarios' && (
          <ScenarioGuideTab
            repo={repo}
            allScenarios={allScenarios}
            allMasterCards={allMasterCards}
            ownedCards={inventory.ownedCards}
            selectedScenarioId={ui.guideScenarioId}
            setSelectedScenarioId={setGuideScenarioId}
            setBuildParams={setBuildField('params')}
            setSelectedDeckIndex={setBuildField('selectedDeckIndex')}
            setActiveTab={setActiveTab}
            onInspectCardInCompare={(cardId) => {
              dispatchUi({
                type: 'PATCH_GROUP',
                group: 'compare',
                payload: { card1: cardId, mode: 'cards' },
              });
              setActiveTab('compare');
            }}
          />
        )}

          {ui.activeTab === 'info' && (
            <InfoTab
              dbMeta={dbMeta}
              allMasterUmas={allMasterUmas}
              allMasterCards={allMasterCards}
              allScenarios={allScenarios}
              ownedUmas={inventory.ownedUmas}
              ownedCards={inventory.ownedCards}
              ownedParents={inventory.ownedParents}
              isSyncing={isSyncing}
              syncStatus={syncStatus}
              handleSyncRemote={handleSyncRemote}
              setActiveTab={setActiveTab}
            />
          )}
          </div>
        </Suspense>
      </main>

      <footer className="mt-auto border-t border-line bg-surface">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-2 font-semibold">
            <CarotLabsLogo size="sm" />
            <span>· Academia Tracen · Otimizador Global</span>
            {syncStatus?.state && syncStatus.state !== 'idle' && <span role="status" data-testid="auto-sync-footer" className="text-2xs text-ink-secondary">
              {syncStatus.state==='checking' ? 'Verificando banco…' : syncStatus.state==='current' ? 'Banco verificado' : syncStatus.state==='partial' ? 'Dados parcialmente verificados' : 'Banco local'}
            </span>}
          </span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className="min-h-[40px] sm:min-h-0 px-1 inline-flex items-center hover:text-ink transition-colors whitespace-nowrap"
            >
              Inventário
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('build')}
              className="min-h-[40px] sm:min-h-0 px-1 inline-flex items-center hover:text-ink transition-colors whitespace-nowrap"
            >
              Simulador
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scenarios')}
              className="min-h-[40px] sm:min-h-0 px-1 inline-flex items-center hover:text-ink transition-colors whitespace-nowrap"
            >
              Cenários
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className="min-h-[40px] sm:min-h-0 px-1 inline-flex items-center hover:text-ink transition-colors whitespace-nowrap">Calendário</button>
            <button
              type="button"
              onClick={() => setActiveTab('info')}
              className="min-h-[40px] sm:min-h-0 px-1 inline-flex items-center hover:text-ink transition-colors whitespace-nowrap"
            >
              Fontes &amp; Banco
            </button>
          </div>
        </div>
      </footer>

      {(inventory.isAddModalOpen ||
        inventory.editingUma ||
        (inventory.editingCard && inventory.editingCardMaster) ||
        inventory.isBulkEditCardsOpen ||
        inventory.isBulkEditUmasOpen ||
        inventory.isTransferModalOpen ||
        inventory.isClearInventoryModalOpen ||
        inventory.parentModalState) && (
        <Suspense fallback={null}>
          <InventoryModals
            repo={repo}
            engine={engine}
            allMasterUmas={allMasterUmas}
            allMasterCards={allMasterCards}
            {...inventory}
          />
        </Suspense>
      )}
    </div>
  );
}