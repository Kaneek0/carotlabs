import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Trophy,
  AlertCircle,
  ArrowLeftRight,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  X,
  Sparkles,
  Plus,
  Search,
  Trash2,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { SupportCardThumb, SupportTypeIcon, SupportCardStatsStrip } from '../GameVisuals';
import { formatUncapLabel, getSupportCardLevel } from '../gameVisualHelpers';
import { evaluateCardGoldSkillsForBuild, scoreCardSkillSynergy } from '../../engine/SkillRecommender';
import { eligibleSwapCards, rankDeckSwapCards } from '../../engine/deckSwapRanking';
import SectionDrawer from '../SectionDrawer';
import { matchMetaDeckSlots } from '../../engine/metaCompare';
import { formatDeckRatio } from '../../data/deckRatios';
import { describeCardSynergy, describeDeckSynergy, describeSwapImpact, synergyToneClass } from '../../engine/synergyPresentation';
import { Button, Panel, Pennant, formatStatLabel } from '../ui';

const SWAP_TYPE_FILTERS = [
  { id: 'ALL', label: 'Todas' },
  { id: 'Speed', label: 'Speed' },
  { id: 'Stamina', label: 'Stamina' },
  { id: 'Power', label: 'Power' },
  { id: 'Guts', label: 'Guts' },
  { id: 'Wisdom', label: 'Wit' },
  { id: 'Friend', label: 'Pal' },
  { id: 'Group', label: 'Group' },
];

export default function BuildDeckWorkspace({
  repo,
  buildParams,
  targetMaster,
  activeScenario,
  decks,
  activeDeck,
  sixDeckSlots,
  displayedDeckScore,
  displayedPortfolio,
  hasSlotOverrides,
  swapRankingContext = null,
  expandedSwapSlot,
  setExpandedSwapSlot,
  handleSwapSlotCard,
  handleResetSlotCard,
  handleResetAllSlots,
  observedMeta = null,
  careerMeta = null,
  metaReferenceDeck,
  metaComparison,
  isManualMode = false,
  onAutoRecommend = null,
  onClearDeckToEmpty = null,
  allUsableOwnedCards = null,
  allUsableRentalCards = null,
  ratioPresets = null,
  selectedPresetId = null,
  onSelectRatioPreset = null,
}) {
  const [swapSearch, setSwapSearch] = useState('');
  const [swapTypeFilter, setSwapTypeFilter] = useState('ALL');
  const [isRatioPanelOpen, setIsRatioPanelOpen] = useState(false);
  const swapTitleRef = useRef(null);
  const swapDialogRef = useRef(null);
  const swapTriggerRefs = useRef({});
  const prevOpenSlotRef = useRef(null);
  const returnFocusSlotRef = useRef(null);

  const hasFullPools = Array.isArray(allUsableOwnedCards) || Array.isArray(allUsableRentalCards);
  const hasAnyCardInDeck = sixDeckSlots.some((s) => !s.isEmpty);
  const synergyContext = { ...swapRankingContext, repo, scenario: activeScenario,
    uma: targetMaster, distance: buildParams.distance, style: buildParams.style,
    surface: buildParams.surface, goalMode: buildParams.goalMode || 'career' };
  const deckSynergy = describeDeckSynergy(activeDeck, { ...synergyContext, cards: sixDeckSlots, portfolio: displayedPortfolio });
  const refSynergy = metaReferenceDeck ? describeDeckSynergy(metaReferenceDeck, synergyContext) : null;
  const renderFit = (card, master, detail = true, options = {}) => {
    const fit = describeCardSynergy({ ...card, master }, { ...synergyContext, deckCards: sixDeckSlots, ...options });
    return <div data-testid="card-synergy" title={[...fit.reasons, ...fit.cautions].join(' · ')} className="space-y-0.5">
      <div className={'text-2xs font-extrabold ' + synergyToneClass(fit.tone)}>Sinergia {fit.label.toLowerCase()}</div>
      {detail && fit.reason && <div className="text-2xs text-ink-secondary break-words">
        {fit.reason}{fit.reasons.find(r=>r.startsWith('Complementa o deck')) ? ' · ' + fit.reasons.find(r=>r.startsWith('Complementa o deck')) : ''}
      </div>}
      {detail && fit.cautions.some(r=>r.includes('Gold já oferecida')) && <div className="text-2xs text-ink-muted">Gold repetida no deck</div>}
    </div>;
  };

  const initialStatOptions = useMemo(() => {
    const chosen = new Map();
    const ownedIds = new Set((allUsableOwnedCards || []).map(c=>c.cardId));
    const selectedIds = new Set(sixDeckSlots.filter(c=>!c.isEmpty).map(c=>c.cardId));
    for (const [pool, rental] of [[allUsableOwnedCards || [], false], [allUsableRentalCards || [], true]]) {
      for (const card of pool) {
        const master = repo.getSupportCard(card.cardId);
        const total = Object.values(card.cardStats?.initialStats || master?.effectsByLB?.[String(card.uncapLevel)]?.initialStats || {}).reduce((n,v)=>n+(Number(v)||0),0);
        if (!master || total < 60) continue;
        const previous = chosen.get(card.cardId);
        if (previous && previous.total >= total) continue;
        chosen.set(card.cardId, {card, master, total, rental, owned: ownedIds.has(card.cardId), selected: selectedIds.has(card.cardId)});
      }
    }
    return [...chosen.values()].sort((a,b)=>b.total-a.total || Number(a.rental)-Number(b.rental)).slice(0,4);
  }, [repo, allUsableOwnedCards, allUsableRentalCards, sixDeckSlots]);

  const getAllAlternativesForSlot = useCallback((slot) => {
    if (!slot) return [];
    const pool = hasFullPools
      ? slot.isRental ? allUsableRentalCards || [] : allUsableOwnedCards || []
      : slot.alternatives || [];
    return eligibleSwapCards(repo, sixDeckSlots, slot, pool);
  }, [repo, sixDeckSlots, hasFullPools, allUsableOwnedCards, allUsableRentalCards]);

  const openSwapSlot = useMemo(
    () =>
      expandedSwapSlot !== null
        ? sixDeckSlots.find((s) => {
            const slotIdx = s.sourceIndex ?? s.bayNumber - 1;
            if (slotIdx !== expandedSwapSlot) return false;
            if (hasFullPools) {
              const pool = s.isRental ? allUsableRentalCards || [] : allUsableOwnedCards || [];
              return pool.length > 0;
            }
            return !s.isEmpty && (s.alternatives?.length || 0) > 0;
          }) || null
        : null,
    [expandedSwapSlot, sixDeckSlots, hasFullPools, allUsableOwnedCards, allUsableRentalCards]
  );
  const activeSwapSlotIndex = openSwapSlot
    ? (openSwapSlot.sourceIndex ?? openSwapSlot.bayNumber - 1)
    : null;

  const rankedAlternatives = useMemo(() => {
    if (!openSwapSlot) return [];
    const candidates = getAllAlternativesForSlot(openSwapSlot);
    if (!swapRankingContext) {
      return [...candidates].sort((a, b) => (b.deckScoreDelta ?? b.score ?? 0) - (a.deckScoreDelta ?? a.score ?? 0))
        .map((alt, index) => ({ ...alt, swapRank: index + 1 }));
    }
    return rankDeckSwapCards({ repo, slots: sixDeckSlots, targetSlot: openSwapSlot,
      candidates, context: swapRankingContext, currentScore: displayedDeckScore });
  }, [repo, sixDeckSlots, openSwapSlot, getAllAlternativesForSlot, swapRankingContext, displayedDeckScore]);

  useEffect(() => {
    if (activeSwapSlotIndex === null) return undefined;
    const handleDocumentKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      returnFocusSlotRef.current = activeSwapSlotIndex;
      setExpandedSwapSlot(null);
    };
    document.addEventListener('keydown', handleDocumentKeyDown);
    return () => {
      document.removeEventListener('keydown', handleDocumentKeyDown);
    };
  }, [activeSwapSlotIndex, setExpandedSwapSlot]);

  useEffect(() => {
    const prevSlot = prevOpenSlotRef.current;
    prevOpenSlotRef.current = activeSwapSlotIndex;

    if (activeSwapSlotIndex !== null && prevSlot !== activeSwapSlotIndex) {
      returnFocusSlotRef.current = null;
      setSwapSearch('');
      setSwapTypeFilter('ALL');
      if (swapDialogRef.current && !swapDialogRef.current.open) {
        if (typeof swapDialogRef.current.showModal === 'function') swapDialogRef.current.showModal();
        else swapDialogRef.current.setAttribute('open', '');
      }
      swapTitleRef.current?.focus();
      return;
    }

    if (
      activeSwapSlotIndex === null &&
      prevSlot !== null &&
      returnFocusSlotRef.current !== null
    ) {
      const targetSlot = returnFocusSlotRef.current;
      returnFocusSlotRef.current = null;
      swapTriggerRefs.current[targetSlot]?.focus();
    }
  }, [activeSwapSlotIndex]);

  const handleCloseSwapPanel = (slotIdx) => {
    returnFocusSlotRef.current = slotIdx;
    setExpandedSwapSlot(null);
  };

  const handleUseAlternative = (slotIdx, alt) => {
    returnFocusSlotRef.current = slotIdx;
    handleSwapSlotCard(slotIdx, alt);
  };

  const renderCardGoldLine = (cardMaster, itemGoldSummary) => {
    const goldSummary =
      itemGoldSummary ||
      evaluateCardGoldSkillsForBuild(cardMaster, {
        distance: buildParams.distance,
        style: buildParams.style,
        surface: buildParams.surface,
        goalMode: buildParams.goalMode || 'career',
      });

    if (goldSummary?.bestCompatibleGold) {
      const g = goldSummary.bestCompatibleGold;
      return (
        <div
          title={g.reason}
          className={`rounded-control px-2.5 py-1.5 border text-2xs flex items-center justify-between gap-2 ${
            goldSummary.isGuaranteed
              ? 'build-theme-note build-tone-gold text-gold-text'
              : 'build-theme-note build-tone-gold text-stat-stamina-text'
          }`}
        >
          <span className="font-extrabold truncate">★ {g.skillName}</span>
          <span className="text-2xs font-bold shrink-0 opacity-90">
            {g.tier} · {goldSummary.isGuaranteed ? 'Garantida' : 'RNG'}
          </span>
        </div>
      );
    }

    if (goldSummary?.primaryGold) {
      const p = goldSummary.primaryGold;
      const scopeHint = p.stylesLabel !== 'Todas' ? p.stylesLabel : p.distancesLabel;
      return (
        <div className="rounded-control px-2.5 py-1.5 border border-line bg-surface text-2xs text-ink-muted flex items-center justify-between gap-2">
          <span className="font-semibold truncate">★ {p.skillName}</span>
          <span className="shrink-0 font-bold">Fora do perfil: {scopeHint}</span>
        </div>
      );
    }

    return (
      <div className="text-2xs text-ink-muted px-1">
        Sem Gold Skill de evento (foco em atributos/hints)
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {(buildParams.goalMode || 'career') === 'career' && (
        <Panel variant="subpanel" className="p-2.5 text-xs text-ink-secondary" data-testid="career-usage-prior">
          {careerMeta?.sample ? (
            <>
              <div className="font-extrabold text-ink">Uso observado em Career · {careerMeta.sample.builds.toLocaleString('pt-BR')} decks no cenário</div>
              <div>{careerMeta.sample.from} a {careerMeta.sample.to} · Todas as distâncias e estratégias. Frequência orienta a composição, mas a sinergia é calculada para sua build. <a href={careerMeta.sourceUrl} target="_blank" rel="noreferrer" className="underline editorial-accent">Data: umas.gg</a></div>
            </>
          ) : <span>Sem amostra de uso suficiente para este cenário; referência calculada pelo app.</span>}
        </Panel>
      )}
      {buildParams.goalMode === 'team_trials' && (
        observedMeta ? (
          <SectionDrawer variant="inline" defaultOpen={false} icon={<Trophy className="w-4 h-4 editorial-icon" />}
            title="Uso observado no Team Trials"
            subtitle="A frequência complementa o rendimento, não substitui o inventário."
            summary={observedMeta.sample.builds.toLocaleString('pt-BR') + ' builds distintas · ' + (observedMeta.sample.scope === 'strategy' ? 'estratégia' : 'divisão')}
            accentClass="text-ink">
            <div className="space-y-3 text-xs" data-testid="observed-tt-deck-meta">
              <Panel variant="subpanel" className="p-3 space-y-1">
                <div className="font-extrabold text-ink">{observedMeta.sample.builds.toLocaleString('pt-BR')} builds deste contexto</div>
                <div className="text-ink-secondary">{observedMeta.sample.weeks} semanas do Top 100 oficial · {observedMeta.sample.weekStart} a {observedMeta.sample.weekEnd} · {observedMeta.sample.totalUniqueBuilds.toLocaleString('pt-BR')} builds distintas no total.</div>
                <div className="text-ink-secondary">{observedMeta.sample.scope === 'strategy' ? 'Mesmo cenário, divisão e estratégia.' : 'Amostra da estratégia insuficiente: mesma divisão e cenário, todas as estratégias.'} Builds idênticas observadas em semanas diferentes contam uma vez. Presença não é taxa de vitória.</div>
                <a href={observedMeta.sourceUrl} target="_blank" rel="noreferrer" className="underline editorial-accent">Data: umas.gg</a>
              </Panel>
              <div className="space-y-1">
                <h4 className="font-extrabold text-ink">Estruturas mais usadas</h4>
                {observedMeta.ratios.slice(0,3).map(({ratio,count,share}) => (
                  <div key={JSON.stringify(ratio)} className="rounded-control border border-line bg-subsurface p-2 flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-ink">{formatDeckRatio(ratio)}</span>
                    <span className="text-ink-secondary">{count} · {(share*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <h4 className="font-extrabold text-ink">Cartas mais presentes neste contexto</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                  {observedMeta.usage.filter(row=>repo.getSupportCard(row.cardId)).slice(0,12).map(row=> {
                    const card=repo.getSupportCard(row.cardId);
                    return <div key={row.cardId} className="flex items-center gap-2 rounded-control bg-subsurface border border-line p-2">
                      <SupportCardThumb master={card} size="xs" />
                      <span className="min-w-0 flex-1 font-semibold text-ink truncate" title={card.name}>{card.name}</span>
                      <span className="font-bold text-ink-secondary shrink-0">{(row.share*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%</span>
                    </div>;
                  })}
                </div>
                <p className="text-ink-muted">Uso observado orienta a escolha da composição e desempata; não é uma medida de rendimento.</p>
              </div>
            </div>
          </SectionDrawer>
        ) : (
          <Panel variant="subpanel" className="p-2.5 text-xs text-ink-secondary">
            Sem amostra observada suficiente para este cenário e divisão; usando somente a avaliação do app.
          </Panel>
        )
      )}
      {initialStatOptions.length > 0 && (
        <SectionDrawer variant="inline" defaultOpen={false} title="Destaques de início de carreira"
          subtitle="Cartas que entregam vários atributos logo no início; alternativas situacionais, não escolhas obrigatórias."
          summary={initialStatOptions.length + ' opções'} accentClass="text-ink">
          <div data-testid="initial-stat-options" className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {initialStatOptions.map(({card, master, total, rental, owned, selected}) => {
              const usage = (observedMeta || careerMeta)?.usage?.find(row=>row.cardId===card.cardId);
              return <Panel variant="subpanel" key={card.cardId} className="flex gap-2 p-2 items-start">
                <SupportCardThumb master={master} size="xs" uncapLevel={card.uncapLevel} cardLevel={card.cardLevel} />
                <div className="min-w-0 space-y-0.5">
                  <div className="font-extrabold text-ink">{master.name}</div>
                  <div className="font-bold editorial-accent">+{total} atributos iniciais no LB indicado</div>
                  <div className="text-ink-secondary">{selected ? 'Na build atual · ' : ''}{rental ? 'Empréstimo MLB' : 'Inventário · ' + formatUncapLabel(card.uncapLevel)}{owned && rental ? ' (sua cópia tem LB menor)' : ''}</div>
                  {usage && <div className="text-ink-secondary">{usage.count}/{(observedMeta || careerMeta).sample.builds} builds observadas · {(usage.share*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%</div>}
                  {renderFit(card, master)}
                </div>
              </Panel>;
            })}
          </div>
        </SectionDrawer>
      )}
      {decks.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-2xs font-extrabold uppercase tracking-wide text-ink-muted">
                  Estrutura Recomendada
                </span>
                {activeDeck?.ratioSummary && (
                  <span className="text-2xs font-mono font-extrabold px-2 py-0.5 rounded-chip border editorial-badge">
                    {activeDeck.ratioSummary}
                  </span>
                )}
              </div>
              <span className="text-2xs text-ink-secondary block">
                {isManualMode && !hasAnyCardInDeck
                  ? 'As 6 baias começam vazias: monte carta por carta ou clique em Recomendar Melhor Build.'
                  : isManualMode
                    ? `Montagem manual (${sixDeckSlots.filter((s) => !s.isEmpty).length}/6 baias · Sinergia ${deckSynergy.label.toLowerCase()})`
                    : activeDeck?.description || 'Melhor build calculada com base nas cartas do seu inventário.'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {Array.isArray(ratioPresets) && ratioPresets.length > 0 && onSelectRatioPreset && (
                <Button
                  type="button"
                  variant={isRatioPanelOpen ? 'secondary' : 'tertiary'}
                  size="sm"
                  aria-expanded={isRatioPanelOpen}
                  onClick={() => setIsRatioPanelOpen((prev) => !prev)}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Estruturas ({ratioPresets.length})</span>
                </Button>
              )}
              {onAutoRecommend && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  data-testid="btn-auto-recommend-deck"
                  onClick={onAutoRecommend}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Recomendar Melhor Build</span>
                </Button>
              )}
              {onClearDeckToEmpty && (hasAnyCardInDeck || !isManualMode) && (
                <Button
                  type="button"
                  variant="tertiary"
                  size="sm"
                  data-testid="btn-clear-deck-slots"
                  onClick={onClearDeckToEmpty}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar Deck</span>
                </Button>
              )}
            </div>
          </div>

          {isRatioPanelOpen &&
            Array.isArray(ratioPresets) &&
            ratioPresets.length > 0 &&
            onSelectRatioPreset && (
              <div className="tracen-drawer-body rounded-card border build-theme-outline bg-surface p-3 sm:p-4 space-y-3 shadow-paper">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h4 className="text-sm font-extrabold text-ink flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-turf shrink-0" />
                      <span>Estruturas do Cenário — {activeScenario?.name || 'Global'}</span>
                    </h4>
                    <p className="text-xs text-ink-secondary">
                      {ratioPresets.length} proporções prontas · clique em Usar para montar o melhor
                      deck com as suas cartas nessa estrutura
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsRatioPanelOpen(false)}
                    aria-label="Fechar painel de estruturas"
                    title="Fechar painel de estruturas"
                    className="min-h-[40px] min-w-[40px] rounded-control bg-subsurface border border-line-strong build-accent-hover text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {ratioPresets.map((preset) => {
                    const isActive = !isManualMode && selectedPresetId === preset.id;
                    const ratioEntries = Object.entries(preset.ratio || {}).filter(
                      ([, qty]) => Number(qty) > 0
                    );

                    return (
                      <div
                        key={preset.id}
                        className={`rounded-card border px-3 py-2 space-y-1.5 transition-colors ${
                          isActive
                            ? 'build-theme-outline bg-surface'
                            : 'border-line bg-subsurface hover:border-line-strong'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 min-w-0">
                          <span className="text-xs font-extrabold font-mono text-ink leading-snug">
                            {preset.label}
                          </span>
                          <span className="text-2xs font-bold text-ink-muted whitespace-nowrap shrink-0">
                            {preset.tag}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1 min-w-0">
                            {ratioEntries.map(([cardType, qty]) => (
                              <span
                                key={cardType}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-chip bg-surface border border-line text-2xs font-bold text-ink-secondary"
                              >
                                <SupportTypeIcon type={cardType} size="xs" />
                                <span className="font-mono tabular-nums">{qty}</span>
                              </span>
                            ))}
                          </div>

                          <div className="shrink-0">
                            {isActive ? (
                              <span className="px-2.5 py-1 rounded-pill border editorial-badge text-2xs font-extrabold whitespace-nowrap">
                                Atual
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectRatioPreset(preset.id);
                                  setIsRatioPanelOpen(false);
                                }}
                                className="px-3 py-1 rounded-pill bg-[var(--theme-accent)] text-[var(--theme-accent-on)] hover:opacity-90 text-2xs font-extrabold transition-opacity whitespace-nowrap"
                              >
                                Usar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          {!isManualMode && activeDeck && (
            <Panel
              variant="subpanel"
              className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary px-3 py-2"
            >
              <span className="font-bold text-ink min-w-0">{activeDeck.title}</span>
              <div data-testid="deck-synergy" className="text-right">
                <div className={'font-extrabold ' + synergyToneClass(deckSynergy.tone)}>{activeDeck.ratioSummary} · Sinergia {deckSynergy.label.toLowerCase()}</div>
                <div className="text-2xs text-ink-secondary">{deckSynergy.reason}</div>
              </div>
            </Panel>
          )}
        </div>
      )}

      {!isManualMode && hasSlotOverrides && (
        <div className="text-xs text-ink build-theme-note border rounded-control px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-medium">
          <span className="flex items-center gap-2">
            <ArrowLeftRight className="w-3.5 h-3.5 editorial-icon shrink-0" />
            <span>
              Deck personalizado · Sinergia {deckSynergy.label.toLowerCase()}.
            </span>
          </span>
          <button
            type="button"
            onClick={handleResetAllSlots}
            className="px-2.5 py-1 rounded-control bg-surface border border-line editorial-accent build-accent-hover text-2xs font-extrabold flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Restaurar deck
          </button>
        </div>
      )}

      {!isManualMode && activeDeck && activeDeck.ownedCardsUsed < 5 && (
        <div className="text-xs text-ink build-theme-note build-tone-gold border rounded-control px-3.5 py-2.5 flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 text-gold-text shrink-0" />
          <span>
            Você possui {activeDeck.ownedCardsUsed} carta(s) elegível(is) para os 5 slots
            próprios.
            {activeDeck.excludedOwnCharCards?.length > 0 && (
              <>
                {' '}
                ({activeDeck.excludedOwnCharCards.join(', ')} ignorada por ser a própria{' '}
                {targetMaster.name}.)
              </>
            )}
          </span>
        </div>
      )}

      {/* DECK RECOMENDADO (SEMPRE 6 BAIAS: 5 PRÓPRIAS + 1 EMPRÉSTIMO) */}
      <div
        data-testid="build-deck-bays-grid"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 grid-flow-row-dense gap-3"
      >
        {sixDeckSlots.map((item) => {
          const bayNum = item.bayNumber;
          const srcIdx = item.sourceIndex ?? bayNum - 1;
          const alternatives = getAllAlternativesForSlot(item);
          const isSwapOpen = expandedSwapSlot === srcIdx;
          const renderSwapDrawer = () => {
            if (!isSwapOpen || alternatives.length === 0) return null;
            const normQuery = swapSearch.trim().toLowerCase();
            const filteredAlts = rankedAlternatives.filter((alt) => {
              const altMaster = repo.getSupportCard(alt.cardId);
              if (!altMaster) return false;
              if (swapTypeFilter !== 'ALL' && altMaster.cardType !== swapTypeFilter) {
                return false;
              }
              if (normQuery) {
                const nameMatch = String(altMaster.name || '').toLowerCase().includes(normQuery);
                const titleMatch = String(altMaster.title || '').toLowerCase().includes(normQuery);
                const goldName = String(
                  alt.goldSummary?.bestCompatibleGold?.skillName || ''
                ).toLowerCase();
                if (!nameMatch && !titleMatch && !goldName.includes(normQuery)) return false;
              }
              return true;
            });

            return (
              <dialog id="swap-panel" ref={swapDialogRef}
                data-testid={`deck-swap-drawer-${bayNum}`}
                aria-modal="true" aria-labelledby="swap-panel-title"
                onCancel={(event) => { event.preventDefault(); handleCloseSwapPanel(srcIdx); }}
                onClick={(event) => { if (event.target === event.currentTarget) handleCloseSwapPanel(srcIdx); }}
                className="skill-picker-dialog m-auto w-11/12 max-w-4xl max-h-[90dvh] overflow-hidden rounded-card border border-line-strong bg-surface p-0 text-ink shadow-paper backdrop:bg-black/60">
                <div className="flex flex-col max-h-[88dvh] p-3 sm:p-4 gap-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <h4
                        id="swap-panel-title"
                        ref={swapTitleRef}
                        tabIndex={-1}
                        className="text-sm font-extrabold text-ink focus:outline-none"
                      >
                        {item.isEmpty
                          ? `Escolher carta para a Baia ${bayNum}`
                          : `Trocar carta da Baia ${bayNum}`}
                      </h4>
                      <p className="text-xs text-ink-secondary">
                        {item.isRental
                          ? `Todas as cartas de empréstimo utilizáveis (MLB · ${filteredAlts.length})`
                          : `Todas as cartas utilizáveis do inventário (${filteredAlts.length})`}
                        {!item.isEmpty && ' · diferença em relação à carta atual'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCloseSwapPanel(srcIdx)}
                      aria-label="Fechar painel de troca"
                      title="Fechar painel de troca"
                      className="min-h-[40px] min-w-[40px] rounded-control bg-subsurface border border-line-strong build-accent-hover text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {alternatives.length > 4 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={swapSearch}
                          onChange={(e) => setSwapSearch(e.target.value)}
                          placeholder="Buscar carta ou Gold Skill..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-control bg-subsurface border border-line text-xs text-ink placeholder:text-ink-muted build-accent-hover focus-visible:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {SWAP_TYPE_FILTERS.map((tf) => (
                          <button
                            key={tf.id}
                            type="button"
                            onClick={() => setSwapTypeFilter(tf.id)}
                            className={`px-2 py-1 rounded-control text-2xs font-bold border transition-colors ${
                              swapTypeFilter === tf.id
                                ? 'editorial-badge border-line-strong'
                                : 'bg-subsurface border-line text-ink-secondary hover:border-turf'
                            }`}
                          >
                            {tf.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="text-2xs text-ink-secondary">
                    <span className="font-extrabold editorial-accent">Top 3 recomendadas</span> · impacto técnico no deck atual (treino, sinergia, cobertura, Link e ajustes).
                    {swapRankingContext?.parentGoal?.skills?.length > 0 && ' No modo Parents, cobertura dos White Sparks escolhidos vem primeiro.'}
                  </p>
                  {!item.isEmpty && rankedAlternatives.length > 0 && rankedAlternatives.every((alt) => alt.deckScoreDelta < 0 && !(alt.parentCoverageDelta > 0)) && (
                    <div className="rounded-control border border-line bg-subsurface px-2.5 py-2 text-xs text-ink-secondary">
                      A carta atual ainda é melhor para esta build. As recomendações abaixo são as melhores alternativas disponíveis.
                    </div>
                  )}
                  {filteredAlts.length === 0 ? (
                    <div className="py-6 text-center text-xs text-ink-muted">
                      Nenhuma carta encontrada com este filtro.
                    </div>
                  ) : (
                    <div className="skill-picker-scroll min-h-0 grid grid-cols-1 md:grid-cols-2 gap-2.5 overflow-y-auto pr-1">
                      {filteredAlts.map((alt) => {
                        const altMaster = repo.getSupportCard(alt.cardId);
                        if (!altMaster) return null;
                        const delta = Number.isFinite(alt.deckScoreDelta) ? alt.deckScoreDelta : null;
                        const deltaText = item.isEmpty ? 'Preenche a baia disponível' : delta == null ? 'Alternativa para a build' : describeSwapImpact(delta);
                        const recommended = alt.swapRank <= 3;
                        const lbLabel = formatUncapLabel(alt.uncapLevel);
                        const { level: altLevel } = getSupportCardLevel(
                          altMaster.rarity || 'SR',
                          alt.uncapLevel,
                          alt.cardLevel
                        );
                        const altGold = alt.goldSummary?.bestCompatibleGold?.skillName || null;

                        return (
                          <div
                            key={alt.cardId}
                            data-swap-card={alt.cardId} data-swap-rank={alt.swapRank}
                            className="rounded-card border border-line bg-subsurface p-2.5 sm:p-3 flex flex-col gap-2 min-[360px]:flex-row min-[360px]:items-center min-[360px]:justify-between min-[360px]:gap-2.5"
                          >
                            <div className="flex items-start gap-2.5 min-w-0 w-full min-[360px]:flex-1">
                              <SupportCardThumb
                                master={altMaster}
                                size="xs"
                                uncapLevel={alt.uncapLevel}
                                cardLevel={alt.cardLevel}
                              />
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div
                                  className="text-xs font-extrabold text-ink leading-snug line-clamp-2 break-words"
                                  title={altMaster.name}
                                >
                                  {altMaster.name}
                                  {activeScenario?.linkCardId === alt.cardId && (
                                    <span className="ml-1.5 text-2xs text-gold-text font-black">
                                      LINK
                                    </span>
                                  )}
                                </div>
                                <div className="text-2xs text-ink-secondary break-words">
                                  {altMaster.rarity} {lbLabel} Lv{altLevel} ·{' '}
                                  {formatStatLabel(altMaster.cardType)}
                                  {altGold ? ' · ★ ' + altGold : ''}
                                </div>
                                {renderFit(alt, altMaster, true, { replaceCardId: item.cardId })}
                                {recommended && (
                                  <div className="flex items-center gap-1 text-2xs font-extrabold editorial-accent">
                                    <Sparkles className="size-3 shrink-0" /> {alt.swapRank === 1 ? 'Melhor alternativa' : 'Recomendada · Top ' + alt.swapRank}
                                  </div>
                                )}
                                {Number.isFinite(alt.parentCoverageDelta) && alt.parentCoverageDelta !== 0 && (
                                  <div className="text-2xs font-semibold text-ink-secondary">
                                    {alt.parentCoverageDelta > 0 ? '+' : ''}{alt.parentCoverageDelta} White Sparks cobertos
                                  </div>
                                )}
                                <div
                                  className={`text-2xs font-semibold ${
                                    delta > 0 ? 'text-turf' : 'text-ink-secondary'
                                  }`}
                                >
                                  {deltaText}
                                </div>
                              </div>
                            </div>

                            <div className="w-full min-[360px]:w-auto min-[360px]:shrink-0 flex justify-end border-t border-line pt-2 min-[360px]:border-t-0 min-[360px]:pt-0">
                              <button type="button" onClick={() => handleUseAlternative(srcIdx, alt)}
                                className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-pill bg-[var(--theme-accent)] text-[var(--theme-accent-on)] hover:opacity-90 text-xs font-extrabold transition-opacity whitespace-nowrap">
                                Usar
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </dialog>
            );
          };

          if (item.isEmpty) {
            const canPickManual = isManualMode && alternatives.length > 0;
            return (
              <React.Fragment key={`slot-empty-${bayNum}`}>
                <div
                  data-testid={`deck-slot-empty-${bayNum}`}
                  className={`relative p-3.5 rounded-card border flex flex-col gap-2.5 justify-between min-h-[168px] transition-colors ${
                    isSwapOpen
                      ? 'border-2 build-theme-outline bg-surface shadow-paper'
                      : 'border-dashed border-line-strong bg-subsurface/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 text-2xs font-bold border-b border-line pb-2">
                    <span className="text-ink-muted flex items-center gap-1.5">
                      <span
                        aria-label={`Baia ${bayNum}`}
                        className={`w-7 h-7 rounded-pill border-2 flex items-center justify-center font-mono text-xs font-extrabold leading-none shrink-0 ${
                          item.isRental
                            ? 'editorial-badge'
                            : 'border-dashed border-line-strong bg-surface text-ink-muted'
                        }`}
                      >
                        {bayNum}
                      </span>
                      <span className="font-mono uppercase tracking-wider text-ink-muted whitespace-nowrap">
                        BAIA {bayNum}
                      </span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-chip font-mono font-extrabold whitespace-nowrap ${
                        item.isRental
                          ? 'editorial-badge border'
                          : 'bg-surface border border-line text-ink-muted'
                      }`}
                    >
                      {item.isRental ? 'EMPRÉSTIMO' : 'VAZIO'}
                    </span>
                  </div>
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-3 px-2 gap-2">
                    <span className="text-xs font-bold text-ink-secondary">
                      {canPickManual
                        ? item.isRental
                          ? 'Escolha a carta de empréstimo (MLB)'
                          : 'Slot próprio vazio'
                        : item.isRental
                          ? 'Nenhuma carta de empréstimo disponível'
                          : 'Slot próprio sem carta elegível'}
                    </span>
                    {canPickManual ? (
                      <button
                        ref={(el) => {
                          if (el) {
                            swapTriggerRefs.current[srcIdx] = el;
                          } else {
                            delete swapTriggerRefs.current[srcIdx];
                          }
                        }}
                        type="button"
                        aria-haspopup="dialog" aria-expanded={isSwapOpen}
                        aria-controls={isSwapOpen ? 'swap-panel' : undefined}
                        aria-label={`Escolher carta para a Baia ${bayNum}`}
                        onClick={() => {
                          if (isSwapOpen) {
                            handleCloseSwapPanel(srcIdx);
                          } else {
                            setExpandedSwapSlot(srcIdx);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-pill border text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                          isSwapOpen
                            ? 'editorial-badge border-line-strong'
                            : 'bg-surface border-line-strong text-ink build-accent-hover'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{item.isRental ? 'Escolher Empréstimo' : 'Escolher Carta'}</span>
                      </button>
                    ) : (
                      <span className="text-2xs text-ink-muted">
                        {item.isRental
                          ? 'Verifique o catálogo de cartas de suporte.'
                          : 'Adicione mais cartas no Inventário para completar as 5 baias próprias.'}
                      </span>
                    )}
                  </div>
                </div>
                {renderSwapDrawer()}
              </React.Fragment>
            );
          }

          const cardMaster = repo.getSupportCard(item.cardId);
          const lbKey = String(item.uncapLevel ?? (item.isRental ? 4 : 0));
          const cardStats =
            item.cardStats ||
            cardMaster?.effectsByLB?.[lbKey] ||
            cardMaster?.effectsByLB?.['4'] ||
            {};

          return (
            <React.Fragment key={`slot-${bayNum}`}>
              <div
                className={`deck-bay-card relative min-w-0 p-3.5 rounded-card flex flex-col gap-2.5 transition-colors ${
                  isSwapOpen
                    ? 'bg-surface border border-b-[3px] build-theme-outline shadow-paper'
                    : item.isRental
                      ? 'build-theme-note border border-b-[3px] shadow-paper-pressed'
                      : item.isSwapped
                        ? 'build-theme-note border border-b-[3px]'
                        : 'bg-subsurface border border-b-[3px] border-line hover:border-line-strong'
                }`}
              >
                {/* Cabeçalho de Baia de Largada com número de peito circular */}
                <div className="deck-bay-header items-center gap-x-1.5 gap-y-1.5 text-2xs font-bold border-b border-line pb-2">
                  <span className="text-ink-secondary flex items-center gap-1.5 shrink-0">
                    <span
                      aria-label={`Baia ${bayNum}`}
                      className={`w-6 h-6 rounded-pill border-2 flex items-center justify-center font-mono text-2xs font-extrabold leading-none shrink-0 ${
                        isSwapOpen
                          ? 'editorial-badge'
                          : item.isRental
                            ? 'editorial-badge'
                            : activeScenario?.linkCardId === item.cardId
                              ? 'bg-scn-accent text-scn-accent-on border-scn-accent'
                              : 'bg-surface text-ink border-line-strong'
                      }`}
                    >
                      {bayNum}
                    </span>
                    <span className="font-mono uppercase tracking-normal text-ink-muted whitespace-nowrap">
                      BAIA {bayNum}
                    </span>
                  </span>

                  {item.isRental ? (
                    <span
                      title={`Carta de Empréstimo · MLB Lv${getSupportCardLevel(cardMaster?.rarity || 'SSR', 4, null).level}`}
                      className="px-1.5 py-0.5 rounded-chip editorial-badge border font-mono font-extrabold whitespace-nowrap"
                    >
                      EMPRÉSTIMO
                    </span>
                  ) : (
                    <span
                      title="Limit Break e Nível do seu inventário"
                      className={`px-1.5 py-0.5 rounded-chip font-mono font-extrabold whitespace-nowrap ${
                        item.uncapLevel === 4
                          ? 'build-tone-chip text-gold-text border'
                          : 'editorial-badge border'
                      }`}
                    >
                      {(() => {
                        const { level } = getSupportCardLevel(
                          cardMaster?.rarity || 'SR',
                          item.uncapLevel,
                          item.cardLevel
                        );
                        return `${formatUncapLabel(item.uncapLevel)} Lv${level}`;
                      })()}
                    </span>
                  )}
                  <div className="deck-bay-actions min-h-[40px] sm:min-h-[28px] min-w-0 items-stretch gap-1.5">
                    {(item.isSwapped || isManualMode) && (
                      <button
                        type="button"
                        onClick={() => handleResetSlotCard(srcIdx)}
                        title={isManualMode ? 'Remover carta desta baia' : 'Voltar para a carta original'}
                        aria-label={
                          isManualMode
                            ? `Remover carta da Baia ${bayNum}`
                            : `Voltar carta original na Baia ${bayNum}`
                        }
                        className="w-10 sm:w-7 rounded-pill bg-surface border border-line text-sky hover:border-sky inline-flex items-center justify-center"
                      >
                        {isManualMode ? <X className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />}
                      </button>
                    )}
                    {alternatives.length > 0 && (
                      <button
                        ref={(el) => {
                          if (el) {
                            swapTriggerRefs.current[srcIdx] = el;
                          } else {
                            delete swapTriggerRefs.current[srcIdx];
                          }
                        }}
                        type="button"
                        aria-haspopup="dialog" aria-expanded={isSwapOpen}
                        aria-controls={isSwapOpen ? 'swap-panel' : undefined}
                        aria-label={`${isSwapOpen ? 'Fechar' : 'Abrir'} troca de carta na Baia ${bayNum}`}
                        onClick={() => {
                          if (isSwapOpen) {
                            handleCloseSwapPanel(srcIdx);
                          } else {
                            setExpandedSwapSlot(srcIdx);
                          }
                        }}
                        className={`deck-bay-swap px-2.5 min-w-0 rounded-pill border flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                          isSwapOpen
                            ? 'editorial-badge font-extrabold'
                            : 'bg-surface border-line-strong text-ink build-accent-hover'
                        }`}
                      >
                        <span>Trocar</span>
                        {isSwapOpen ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 items-center">
                  <SupportCardThumb
                    master={cardMaster}
                    size="sm"
                    uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : undefined)}
                    cardLevel={item.cardLevel}
                  />
                  <div className="min-w-0 flex-1">
                    {cardMaster?.title && (
                      <div className="text-2xs text-sakura font-semibold truncate">
                        [{cardMaster.title}]
                      </div>
                    )}
                    <div
                      className="font-extrabold text-sm text-ink truncate"
                      title={cardMaster?.name || item.cardId}
                    >
                      {cardMaster?.name || item.cardId}
                    </div>
                    <div className="text-2xs text-ink-secondary mt-1 flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1 min-w-0 flex-wrap">
                        {cardMaster?.rarity && <Pennant rarity={cardMaster.rarity} size="xs" />}
                        {item.isRental && (
                          <span className="px-1.5 py-0.5 rounded-chip build-tone-chip border text-gold-text font-mono font-extrabold whitespace-nowrap">
                            Lv{getSupportCardLevel(cardMaster?.rarity || 'SSR', 4, null).level}
                          </span>
                        )}
                        {activeScenario?.linkCardId === item.cardId && (
                          <span className="px-1.5 py-0.5 rounded-chip bg-scn-accent-bg tracen-scenario-link font-black whitespace-nowrap">
                            LINK
                          </span>
                        )}
                        {item.isSwapped && (
                          <span className="px-1.5 py-0.5 rounded-chip editorial-badge border font-black whitespace-nowrap">
                            ALT
                          </span>
                        )}
                        {cardMaster?.cardType && (
                          <SupportTypeIcon type={cardMaster.cardType} size="2xs" />
                        )}
                        <span className="truncate font-semibold">
                          {formatStatLabel(cardMaster?.cardType)}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {renderFit(item, cardMaster)}

                {/* GOLD SKILL DA CARTA EM DESTAQUE */}
                {renderCardGoldLine(cardMaster, item.goldSummary)}

                {/* HINTS COMPATÍVEIS */}
                {(() => {
                  const goldName = item.goldSummary?.bestCompatibleGold?.skillName;
                  const hintDetails = cardMaster
                    ? scoreCardSkillSynergy(cardMaster, buildParams.distance, buildParams.style, buildParams.surface,
                      buildParams.goalMode || 'career', { strictDistance: true }).matchedHints.filter(d => d.skillName !== goldName)
                    : [];
                  return hintDetails.length > 0 ? (
                    <div className="text-2xs text-ink-secondary line-clamp-2 break-words flex flex-wrap items-center gap-1">
                      <span className="font-bold text-ink-muted">Hints:</span>
                      {hintDetails.slice(0, 3).map((d, hIdx) => (
                        <span key={`${d.skillName}-${hIdx}`} className="inline-flex items-center gap-1">
                          {hIdx > 0 && <span aria-hidden="true">·</span>}
                          <span>{d.skillName}</span>
                          {d.isDebuff && (
                            <span className="px-1 py-0.5 rounded-chip bg-sakura-bg text-sakura border border-sakura font-black">
                              Debuff
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  ) : null;
                })()}

                <SupportCardStatsStrip
                  master={cardMaster}
                  stats={cardStats}
                  uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : 0)}
                  variant="chips"
                  className="pt-1.5 border-t border-line mt-auto"
                />
              </div>

              {/* GAVETA DE TROCA EM LARGURA TOTAL ABAIXO DA FILEIRA */}
              {renderSwapDrawer()}
            </React.Fragment>
          );
        })}
      </div>

      {/* ANÁLISE DO DECK (EXIBIDA QUANDO HÁ CARTAS MONTADAS) */}
      {hasAnyCardInDeck && activeDeck?.explanation && (() => {
        const filledCards = sixDeckSlots.filter((s) => !s.isEmpty);
        const totalRaceBonus = filledCards.reduce(
          (acc, c) => acc + (Number(c.cardStats?.raceBonus) || 0),
          0
        );
        const mlbCount = filledCards.filter(
          (c) => c.isRental || Number(c.uncapLevel) >= 4
        ).length;
        const hasLinkCard = Boolean(
          activeScenario?.linkCardId &&
            filledCards.some((c) => c.cardId === activeScenario.linkCardId)
        );
        const linkCardName = activeScenario?.linkCardId
          ? repo.getSupportCard(activeScenario.linkCardId)?.name
          : null;

        const compatibleGolds = [];
        const seenGolds = new Set();
        filledCards.forEach((c) => {
          const g = c.goldSummary?.bestCompatibleGold;
          if (g?.skillName && !seenGolds.has(g.skillName)) {
            seenGolds.add(g.skillName);
            compatibleGolds.push({
              name: g.skillName,
              guaranteed: Boolean(c.goldSummary?.isGuaranteed),
              tier: g.tier,
            });
          }
        });

        const statCounts = {};
        filledCards.forEach((c) => {
          const t = repo.getSupportCard(c.cardId)?.cardType;
          if (t) statCounts[t] = (statCounts[t] || 0) + 1;
        });

        const matchedGrowths = Object.entries(targetMaster?.statGains || {})
          .filter(([stat, gain]) => Number(gain) >= 10 && (statCounts[stat] || 0) > 0)
          .map(([stat, gain]) => `+${gain}% ${formatStatLabel(stat)}`);

        const strengths = [];
        if (hasLinkCard && linkCardName) {
          strengths.push(
            `Inclui a carta Link ${linkCardName}, potencializando a mecânica exclusiva de ${activeScenario?.name || 'cenário'} e a economia de energia.`
          );
        }
        if (filledCards.length > 0) {
          strengths.push('Cartas com nível de treino máximo (MLB): ' + mlbCount + '/' + filledCards.length + '.');
        }
        if (compatibleGolds.length > 0) {
          const guaranteedCount = compatibleGolds.filter((g) => g.guaranteed).length;
          const preview = compatibleGolds
            .slice(0, 3)
            .map((g) => g.name)
            .join(', ');
          strengths.push(
            `Entrega ${compatibleGolds.length} Gold Skill${compatibleGolds.length === 1 ? '' : 's'} compatível${compatibleGolds.length === 1 ? '' : 'is'} com ${buildParams.distance} (${guaranteedCount} garantida${guaranteedCount === 1 ? '' : 's'}): ${preview}${compatibleGolds.length > 3 ? ` e +${compatibleGolds.length - 3}` : ''}.`
          );
        }
        if (matchedGrowths.length > 0 && targetMaster?.name) {
          strengths.push(
            `Aproveita diretamente os bônus nativos de crescimento de ${targetMaster.name} (${matchedGrowths.join(', ')}).`
          );
        }
        if (totalRaceBonus >= 35) {
          strengths.push(
            `Soma ${totalRaceBonus}% de Race Bonus no deck${activeScenario?.id === 'scenario_mnt' && totalRaceBonus >= 50 ? ' (atinge a meta de 50%+ no MNT!)' : ', garantindo ótimo retorno de status e Skill Points após corridas'}.`
          );
        }
        const coveredRoles = displayedPortfolio?.covered || [];
        if (coveredRoles.length > 0) {
          strengths.push(
            `Cobre os papéis essenciais da corrida: ${coveredRoles.join(', ')}.`
          );
        }

        const cautions = [];
        const conditionalRoles = displayedPortfolio?.conditionalRoles || [];
        if (conditionalRoles.length > 0) {
          cautions.push('Cobertura condicional (não pontua como garantida): ' + conditionalRoles.join(', ') + '.');
        }
        const missingRoles = displayedPortfolio?.missing || [];
        if (missingRoles.length > 0) {
          cautions.push(
            `Papel(is) em falta para este perfil de corrida: ${missingRoles.join(', ')}.`
          );
        }
        if (
          !hasLinkCard &&
          linkCardName &&
          ['scenario_grandmasters', 'scenario_grand_live', 'scenario_unity_cup'].includes(
            activeScenario?.id
          )
        ) {
          cautions.push(
            `Sem a carta Link ${linkCardName} — você perde parte do bônus mecânico de ${activeScenario?.name}.`
          );
        }
        if (activeScenario?.id === 'scenario_mnt' && totalRaceBonus < 50) {
          cautions.push(
            `Race Bonus atual em ${totalRaceBonus}% (no Make a New Track o ideal é alcançar 50%+).`
          );
        }
        const dupPenalty =
          displayedPortfolio?.duplicatePenalty ?? activeDeck.explanation.breakdown.duplicatePenalty;
        if (dupPenalty < 0) {
          cautions.push(
            `Há sobreposição de skills entre cartas; vale conferir se alguma troca amplia o leque de hints.`
          );
        }

        return (
          <SectionDrawer
            variant="inline"
            defaultOpen={false}
            title="Análise do Deck — Por que este deck é bom"
            subtitle="Compatibilidade qualitativa da composição com a Uma e o objetivo. Uso do meta é uma referência separada."
            summary={`Sinergia ${deckSynergy.label.toLowerCase()} · ${compatibleGolds.length} Golds · ${totalRaceBonus}% Race Bonus`}
            accentClass="text-sky"
          >
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-2xs">
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Sinergia da composição</div>
                  <div className={'font-black ' + synergyToneClass(deckSynergy.tone)}>{deckSynergy.label}</div>
                  <div className="text-ink-secondary">{deckSynergy.reason}</div>
                </Panel>
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Papéis cobertos</div>
                  <div className="font-black text-ink">{coveredRoles.length ? coveredRoles.join(' · ') : 'Sem cobertura suficiente'}</div>
                </Panel>
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Race Bonus</div>
                  <div className="font-black text-sky tabular-nums">{totalRaceBonus}%</div>
                </Panel>
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Gold Skills compatíveis</div>
                  <div className="font-black text-ink">{compatibleGolds.filter(g => g.guaranteed).length} garantidas · {compatibleGolds.filter(g => !g.guaranteed).length} condicionais</div>
                </Panel>
              </div>

              <div
                className={`grid grid-cols-1 ${cautions.length > 0 ? 'lg:grid-cols-2' : ''} gap-3`}
              >
                <div className="rounded-control border build-theme-note p-3 space-y-2">
                  <div className="text-2xs font-extrabold uppercase tracking-wide text-turf flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Por que este deck funciona bem</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
                    {strengths.map((reason, rIdx) => (
                      <li key={rIdx} className="flex items-start gap-2">
                        <span className="text-turf font-black mt-0.5 shrink-0">•</span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {cautions.length > 0 && (
                  <div className="rounded-control border build-theme-note build-tone-gold p-3 space-y-2">
                    <div className="text-2xs font-extrabold uppercase tracking-wide text-gold-text flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Pontos de atenção</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
                      {cautions.map((note, nIdx) => (
                        <li key={nIdx} className="flex items-start gap-2">
                          <span className="text-gold-text font-black mt-0.5 shrink-0">•</span>
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </SectionDrawer>
        );
      })()}

      {/* BANDEJA UNIFICADA: REFERÊNCIA DO META & LACUNAS (6 SLOTS MLB) */}
      {metaReferenceDeck && (
        <SectionDrawer
          variant="inline"
          defaultOpen={false}
          icon={<Trophy className="w-4 h-4 text-gold-text editorial-icon" />}
          title="Meta × Seu deck"
          subtitle="Referência independente (MLB) e seu deck: compare as cartas e o rendimento técnico."
          summary={metaReferenceDeck.sourceLabel}
          accentClass="text-gold-text"
        >
          <div className="space-y-3" data-testid="meta-deck-comparison">
            <Panel variant="subpanel" className="px-3.5 py-2.5 space-y-1 text-xs">
              <div className="font-black text-gold-text editorial-accent">{metaReferenceDeck.sourceLabel}</div>
              <div className="font-bold text-ink">{metaReferenceDeck.title}</div>
              <div className="text-ink-secondary">A referência mostra o uso do meta; o empréstimo busca o melhor rendimento com suas cinco cartas. Eles podem ser diferentes.</div>
              <div className="text-ink-secondary">{metaReferenceDeck.ratioSummary}</div>
              <div className="text-ink-secondary">
                Referência: sinergia {refSynergy?.label.toLowerCase()}
                {hasAnyCardInDeck ? ' · Seu deck: sinergia ' + deckSynergy.label.toLowerCase() : ''}
              </div>
              {metaReferenceDeck.observedDeckCount != null && (
                <div className="text-ink-secondary">{metaReferenceDeck.observedDeckCount}/{metaReferenceDeck.sample.builds} builds distintas usaram exatamente estas seis cartas. O app avalia a referência em MLB; os níveis observados variam.</div>
              )}
              {metaReferenceDeck.source && (
                <div className="text-ink-secondary">
                  {metaReferenceDeck.source}
                  {metaReferenceDeck.updatedAt ? ' · ' + metaReferenceDeck.updatedAt.split('-').reverse().join('/') : ''}
                </div>
              )}
              {hasAnyCardInDeck && metaComparison && (
                <div className="text-turf font-bold">
                  {metaComparison.matchedKeyCards.length}/{metaReferenceDeck.cards.length} cartas da referência ·{' '}
                  {metaComparison.matchedKeySkills.length} skills de referência presentes
                </div>
              )}
            </Panel>
            <div className="grid grid-cols-2 gap-2 text-xs font-extrabold text-ink">
              <h4>Deck de referência</h4>
              <h4>Seu deck atual</h4>
            </div>
            {matchMetaDeckSlots(metaReferenceDeck.cards, sixDeckSlots.map((card) => ({
              ...card, master: card.master || (card.cardId ? repo.getSupportCard(card.cardId) : null),
            }))).map(({ reference, player, match }) => {
              const refMaster = reference.master || repo.getSupportCard(reference.cardId);
              const playerMaster = player && (player.master || repo.getSupportCard(player.cardId));
              return (
                <div key={reference.cardId} className="grid grid-cols-2 gap-2">
                  <div className="min-w-0 p-2 rounded-card border border-line bg-subsurface space-y-1">
                    <SupportCardThumb master={refMaster} size="xs" uncapLevel={4} />
                    <div className="text-xs font-extrabold text-ink break-words">{refMaster?.name || reference.cardId}</div>
                    <div className="text-2xs text-ink-secondary break-words">
                      {formatStatLabel(refMaster?.cardType)} · MLB{reference.isScenarioLink ? ' · Link' : ''}
                    </div>
                    {renderFit(reference, refMaster, true, { deckCards: metaReferenceDeck.cards })}
                    <div className="text-2xs text-ink-secondary">
                      {reference.ownedInstance ? 'No seu inventário: ' + formatUncapLabel(reference.ownedInstance.uncapLevel) : 'Fora do inventário'}
                    </div>
                  </div>
                  <div className="min-w-0 p-2 rounded-card border border-line bg-subsurface space-y-1">
                    {player ? (
                      <>
                        <SupportCardThumb master={playerMaster} size="xs" uncapLevel={player.uncapLevel} cardLevel={player.cardLevel} />
                        <div className="text-xs font-extrabold text-ink break-words">{playerMaster?.name || player.cardId}</div>
                        <div className="text-2xs text-ink-secondary break-words">
                          {formatStatLabel(playerMaster?.cardType)} · {formatUncapLabel(player.uncapLevel)}{' '}
                          {player.cardLevel != null ? '· Nv. ' + player.cardLevel : ''}
                        </div>
                        {renderFit(player, playerMaster)}
                        <div className="text-2xs font-bold text-turf break-words">
                          {player.isRental ? 'Empréstimo' : 'Inventário'} · {match === 'exact' ? 'Mesma carta' : match === 'type' ? 'Mesmo tipo' : 'Outro tipo'}
                        </div>
                      </>
                    ) : <div className="text-2xs text-ink-secondary">Sem carta para este slot</div>}
                  </div>
                </div>
              );
            })}
            {hasAnyCardInDeck &&
              (metaComparison?.missingRoles?.length > 0 ||
                metaComparison?.missingKeySkills?.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-2xs">
                  {metaComparison.missingRoles?.length > 0 && (
                    <div className="build-theme-note build-tone-pink border rounded-control p-2.5 space-y-1">
                      <div className="font-extrabold text-sakura uppercase">Papéis em falta</div>
                      <div className="flex flex-wrap gap-1">
                        {metaComparison.missingRoles.map((r) => (
                          <span
                            key={r}
                            className="px-2 py-0.5 rounded-chip build-tone-chip border text-sakura font-bold"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {metaComparison.missingKeySkills?.length > 0 && (
                    <div className="build-theme-note build-tone-gold border rounded-control p-2.5 space-y-1">
                      <div className="font-extrabold text-gold-text uppercase">
                        Skills de referência ausentes
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {metaComparison.missingKeySkills.slice(0, 6).map((sk) => (
                          <span
                            key={sk.skillName}
                            className="px-2 py-0.5 rounded-chip build-tone-chip border text-gold-text font-bold"
                          >
                            {sk.skillName}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
          </div>
        </SectionDrawer>
      )}
    </div>
  );
}
