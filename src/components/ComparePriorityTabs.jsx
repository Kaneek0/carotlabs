import React, { useId, useState } from 'react';
import HowToPlayPanel from './compare/HowToPlayPanel';
import ChampionsMeetingPanel from './compare/ChampionsMeetingPanel';
import CardComparisonWorkspace from './compare/CardComparisonWorkspace';
import MetaTierList from './compare/MetaTierList';
import MetaSkillsPanel from './compare/MetaSkillsPanel';
import DeckBuildingGuidePanel from './compare/DeckBuildingGuidePanel';
import PriorityTab from './compare/PriorityTab';
import RaceSimulatorGuidePanel from './RaceSimulatorGuidePanel';
import { Panel } from './ui';

export { PriorityTab };

const DISTANCE_FILTERS = [
  { id: 'ALL', label: 'Todas' },
  { id: 'Sprint', label: 'Sprint' },
  { id: 'Mile', label: 'Mile' },
  { id: 'Medium', label: 'Medium' },
  { id: 'Long', label: 'Long' },
];

const STYLE_FILTERS = [
  { id: 'ALL', label: 'Todas' },
  { id: 'FrontRunner', label: 'Front Runner' },
  { id: 'PaceChaser', label: 'Pace Chaser' },
  { id: 'LateBloomer', label: 'Late Surger' },
  { id: 'EndRunner', label: 'End Closer' },
];

const GUIDE_CARDS = [
  {
    id: 'how_to_play',
    orderLabel: 'Primeiros passos',
    title: 'Como Jogar',
    badge: 'Iniciante',
    footerLeft: 'Primeira carreira',
    footerRight: 'Global',
    scenarioAccent: 'scenario_ura',
    stickerSrc: 'assets/stickers/guide-how-to-play.png',
  },
  {
    id: 'cards',
    orderLabel: 'Guia 1',
    title: 'Analisar & Comparar Cartas',
    badge: 'Análise Técnica',
    footerLeft: 'Analisar ou comparar 6',
    footerRight: 'Skills & Eventos',
    scenarioAccent: 'scenario_unity_cup',
    stickerSrc: 'assets/stickers/guide-cards.png?v=2',
  },
  {
    id: 'meta',
    orderLabel: 'Guia 2',
    title: 'Skills & Comparar Skills',
    badge: 'Ficha PT-BR',
    footerLeft: 'Duração & Efeitos',
    footerRight: 'Compare até 6',
    scenarioAccent: 'scenario_grand_live',
    stickerSrc: 'assets/stickers/tm-opera-o.png',
  },
  {
    id: 'tierlist',
    orderLabel: 'Guia 3',
    title: 'Tier List do Meta',
    badge: 'Ranking SS–B',
    footerLeft: 'Por Tier',
    footerRight: 'Skills · Cartas · Umas',
    scenarioAccent: 'scenario_grandmasters',
    stickerSrc: 'assets/stickers/guide-tierlist.png?v=2',
  },
  {
    id: 'deck_guide',
    orderLabel: 'Guia 4',
    title: 'Como Montar Decks',
    badge: 'Estratégia Global',
    footerLeft: '6 Slots',
    footerRight: 'Proporções',
    scenarioAccent: 'scenario_mnt',
    stickerSrc: 'assets/stickers/guide-decks.png?v=2',
  },
  {
    id: 'champions_meeting',
    orderLabel: 'PvP Global',
    title: 'Champions Meeting',
    badge: 'Modo PvP',
    footerLeft: 'Trio & Skills',
    footerRight: 'Ligas',
    scenarioAccent: 'scenario_grandmasters',
    stickerSrc: 'assets/stickers/guide-skills.png?v=2',
  },
  {
    id: 'race_simulator',
    orderLabel: 'Ferramenta',
    title: 'Simulador de Corridas',
    badge: 'Replay',
    footerLeft: 'Duas Umas',
    footerRight: 'Pista & Skills',
    scenarioAccent: 'scenario_grandmasters',
    stickerSrc: 'assets/stickers/guide-race-replay.png?v=2',
  },
  {
    id: 'upgrades',
    orderLabel: 'Guia 5',
    title: 'Guia de Upgrades',
    badge: 'Inventário',
    footerLeft: 'Prioridades',
    footerRight: 'Umas & Cartas',
    scenarioAccent: 'scenario_ura',
    stickerSrc: 'assets/stickers/guide-upgrades.png?v=2',
  },
];

export function CompareTab(props) {
  const {
    compareMode,
    setCompareMode,
    compareDistance,
    setCompareDistance,
    compareStyle,
    setCompareStyle,
    upgradeGuide,
    upgradeFocus,
    setUpgradeFocus,
    onInspectUma,
    onEditCard,
    onOpenAddModal,
    onInspectCardInCompare,
    onOpenSimulator,
    onOpenScenarioGuide,
    onOpenTeamTrials,
    onOpenCmEditions,
  } = props;
  const [tierMode, setTierMode] = useState('skills');
  const [cardTierMode, setCardTierMode] = useState('usage');
  const tabsId = useId();
  const tabId = (id) => tabsId + '-' + id;

  const pendingUpgradesCount =
    (upgradeGuide?.summary?.pendingUmaUpgradesCount || 0) +
    (upgradeGuide?.summary?.pendingCardLevelCount || 0);

  const showRaceFilters =
    compareMode === 'cards' || compareMode === 'meta' || (compareMode === 'tierlist' && (tierMode === 'skills' || (tierMode === 'cards' && cardTierMode === 'technical')));

  return (
    <div className="space-y-6 min-w-0">
      {/* SELETOR VISUAL DE GUIAS COM STICKERS OFICIAIS */}
      <Panel accent="theme" className="p-3.5 sm:p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-extrabold text-ink">Guias</h2>
          <p className="text-ink-secondary text-sm">
            Comece pela primeira carreira ou consulte os guias de cartas, skills, decks e upgrades.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Seções de Guias"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8"
        >
          {GUIDE_CARDS.map((card) => {
            const isSelected = compareMode === card.id;
            const badgeText =
              card.id === 'upgrades' && pendingUpgradesCount > 0
                ? `${pendingUpgradesCount} pendentes`
                : card.badge;

            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                id={tabId(card.id)}
                aria-controls={tabId('panel')}
                aria-label={card.title}
                tabIndex={isSelected ? 0 : -1}
                onKeyDown={(event) => {
                  const buttons = Array.from(event.currentTarget.parentElement.querySelectorAll('[role="tab"]'));
                  const current = buttons.indexOf(event.currentTarget);
                  const last = buttons.length - 1;
                  const target = {
                    ArrowLeft: current === 0 ? last : current - 1,
                    ArrowRight: current === last ? 0 : current + 1,
                    Home: 0,
                    End: last,
                  }[event.key];
                  if (target === undefined || !buttons[target]) return;
                  event.preventDefault();
                  buttons[target].focus();
                  setCompareMode(GUIDE_CARDS[target].id);
                }}
                data-scenario={card.scenarioAccent}
                onClick={() => setCompareMode(card.id)}
                className={`theme-choice group text-left rounded-card border border-b-[3px] overflow-hidden transition-colors flex items-center sm:items-stretch sm:flex-col justify-between ${
                  isSelected
                    ? 'bg-surface border-line shadow-paper-pressed'
                    : 'bg-subsurface border-line hover:border-line-strong hover:bg-surface'
                }`}
              >
                <div className="relative isolate ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden sm:ml-0 sm:h-auto sm:w-full sm:aspect-[4/3] sm:bg-subsurface sm:p-2.5">
                  <img
                    src={import.meta.env.BASE_URL + card.stickerSrc}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={`relative z-0 w-full h-full object-contain transition-transform duration-200 ${
                      isSelected ? 'scale-105' : 'group-hover:scale-105'
                    }`}
                  />
                  <div
                    className="absolute inset-0 z-10 hidden uma-guide-scrim pointer-events-none sm:block"
                    aria-hidden="true"
                  />
                  <span className="absolute left-2 bottom-2 z-20 pointer-events-none hidden sm:inline text-2xs font-black px-2 py-0.5 rounded-chip bg-scrim-pill text-scrim-ink border border-scrim-ink/25 theme-guide-caption">
                    {badgeText}
                  </span>
                </div>

                <div className="min-w-0 px-1.5 py-2.5 sm:p-3 flex-1 flex flex-col justify-between gap-2 w-full">
                  <div className="space-y-0.5">
                    <span className="text-2xs font-bold text-ink-muted block truncate">
                      {card.orderLabel}
                    </span>
                    <div className="text-sm font-display font-extrabold text-ink leading-tight">
                      {card.title}
                    </div>
                  </div>

                  <div className="hidden sm:flex pt-2 border-t border-line items-center justify-between gap-1 flex-wrap text-2xs font-bold text-ink-secondary">
                    <span>{card.footerLeft}</span>
                    <span className="tracen-scenario-link editorial-accent">{card.footerRight}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      <div role="tabpanel" id={tabId('panel')} aria-labelledby={tabId(compareMode)} tabIndex={0} className="space-y-4 min-w-0 rounded-card">
        {showRaceFilters && (
          <Panel accent="none" className="p-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-2xs font-extrabold text-ink-muted uppercase tracking-wider mr-1">
                  Distância:
                </span>
                {DISTANCE_FILTERS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={compareDistance === opt.id}
                    onClick={() => setCompareDistance(opt.id)}
                    className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                      compareDistance === opt.id
                        ? 'bg-turf-solid text-turf-on border-turf shadow-paper'
                        : 'bg-surface border-line text-ink-secondary hover:border-turf'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {(compareDistance !== 'ALL' || compareStyle !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setCompareDistance('ALL');
                    setCompareStyle('ALL');
                  }}
                  className="text-2xs font-bold text-sakura hover:underline"
                >
                  Limpar filtros
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-2xs font-extrabold text-ink-muted uppercase tracking-wider mr-1">
                Estratégia:
              </span>
              {STYLE_FILTERS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={compareStyle === opt.id}
                  onClick={() => setCompareStyle(opt.id)}
                  className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                    compareStyle === opt.id
                      ? 'bg-turf-solid text-turf-on border-turf shadow-paper'
                      : 'bg-surface border-line text-ink-secondary hover:border-turf'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </Panel>
        )}

        {compareMode === 'how_to_play' ? (
          <HowToPlayPanel onOpenScenarioGuide={onOpenScenarioGuide} onOpenSimulator={onOpenSimulator} onOpenTeamTrials={onOpenTeamTrials} />
        ) : compareMode === 'upgrades' ? (
          <PriorityTab
            embedded
            upgradeGuide={upgradeGuide}
            upgradeFocus={upgradeFocus}
            setUpgradeFocus={setUpgradeFocus}
            onInspectUma={onInspectUma}
            onEditCard={onEditCard}
            onOpenAddModal={onOpenAddModal}
            onInspectCardInCompare={onInspectCardInCompare}
          />
        ) : compareMode === 'deck_guide' ? (
          <DeckBuildingGuidePanel onOpenSimulator={onOpenSimulator} onOpenScenarioGuide={onOpenScenarioGuide} />
        ) : compareMode === 'champions_meeting' ? (
          <ChampionsMeetingPanel onOpenSimulator={onOpenSimulator} onOpenCmEditions={onOpenCmEditions} />
        ) : compareMode === 'race_simulator' ? (
          <RaceSimulatorGuidePanel repo={props.repo} setup={props.raceLabSetup} allMasterUmas={props.allMasterUmas} ownedUmas={props.ownedUmas}
            onChange={props.onChangeRaceEdition} onChangeFree={props.onChangeFreeRace} onBack={props.onBackToCmEdition} />
        ) : compareMode === 'tierlist' ? (
          <MetaTierList {...props} tierMode={tierMode} setTierMode={setTierMode} cardTierMode={cardTierMode} setCardTierMode={setCardTierMode} />
        ) : compareMode === 'cards' ? (
          <CardComparisonWorkspace {...props} />
        ) : (
          <MetaSkillsPanel key="skills" {...props} viewMode="skills" />
        )}
      </div>
    </div>
  );
}

export default CompareTab;
