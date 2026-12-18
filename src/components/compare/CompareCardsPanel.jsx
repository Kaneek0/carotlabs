import React, { useRef, useState } from 'react';
import {
  Star,
  BatteryCharging,
  Scale,
  Link2,
} from 'lucide-react';
import {
  SupportCardThumb,
  SupportTypeIcon,
  SupportCardDropdown,
} from '../GameVisuals';
import SectionDrawer from '../SectionDrawer';
import { Panel, Pennant, formatSkillRoleLabel } from '../ui';
import { getScenarioLinksForCard } from '../../data/scenarioGuidesData';
import { formatUncapLabel } from '../gameVisualHelpers';
import {
  tierStyle,
  eventToneClass,
  goldBadgeFor,
} from './compareStyles';
import { estimateEventEnergy } from '../../engine/cardScoring';
import GametoraSkillDetails from './GametoraSkillDetails';
import SupportCardCatalog from './SupportCardCatalog';

const INITIAL_STATS = ['Speed', 'Stamina', 'Power', 'Guts', 'Wit'];

function InitialStats({ stats }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {INITIAL_STATS.filter((stat) => stats?.[stat] > 0).map((stat) => (
        <li key={stat} className="inline-flex items-center gap-1 text-ink">
          <SupportTypeIcon type={stat} size="2xs" />
          <span>{stat} <strong className="tabular-nums">+{stats[stat]}</strong></span>
        </li>
      ))}
    </ul>
  );
}

export default function CompareCardsPanel({
  repo,
  engine,
  analyzeCardBestSkills,
  ownedCards,
  allMasterCards,
  compareCard1,
  setCompareCard1,
  compareDistance,
  compareStyle,
  setCompareSkillA,
  setCompareMode,
  onOpenScenarioGuide,
}) {
  const [simulation, setSimulation] = useState(null);
  const pickerRef = useRef(null);
  const uncapOverride = simulation?.cardId === compareCard1 ? simulation.lb : null;
  const setUncapOverride = (lb) => setSimulation({ cardId: compareCard1, lb });
  const selectCard = (cardId) => {
    setCompareCard1(cardId);
    setSimulation(null);
  };
  const distanceForPower = compareDistance === 'ALL' ? 'Mile' : compareDistance;
  const distanceLabel = compareDistance === 'ALL' ? 'Geral' : compareDistance;
  const master = repo.getSupportCard(compareCard1);
  const sa = analyzeCardBestSkills(master, { distance: compareDistance, style: compareStyle });
  const cardEval = engine.evaluateCardComplete(compareCard1, {
    distance: compareDistance,
    style: compareStyle,
    ownedCards,
    uncapOverride,
  });

  const owned = ownedCards.find((c) => c.cardId === compareCard1);
  const hasOverride = uncapOverride !== null && uncapOverride !== undefined;
  const effectiveUncap = hasOverride
    ? uncapOverride
    : owned
      ? owned.uncapLevel
      : 4;
  const effectiveLevel = hasOverride ? undefined : owned?.cardLevel;
  const score = master
    ? engine.calculateCardPowerScore(
        {
          cardId: compareCard1,
          uncapLevel: effectiveUncap,
          cardLevel: effectiveLevel,
        },
        distanceForPower
      )
    : 0;
  const score0LB = master
    ? engine.calculateCardPowerScore(
        { cardId: compareCard1, uncapLevel: 0 },
        distanceForPower
      )
    : 0;
  const scoreMLB = master
    ? engine.calculateCardPowerScore(
        { cardId: compareCard1, uncapLevel: 4 },
        distanceForPower
      )
    : 0;
  const stats0LB = master?.effectsByLB?.['0'] || {};
  const statsMLB = master?.effectsByLB?.['4'] || {};
  const lbStats =
    master?.effectsByLB?.[String(effectiveUncap)] || master?.effectsByLB?.['4'] || {};
  const initialStats = lbStats.initialStats;

  return (
    <div className="space-y-6">
      <Panel
        data-testid="card-analysis-panel"
        accent="theme"
        className="p-3 sm:p-5 space-y-4 min-w-0"
      >
        <div ref={pickerRef} tabIndex={-1} className="space-y-2 scroll-mt-36">
          <h3 className="font-display text-lg font-extrabold text-ink">Análise individual da carta</h3>
          <p className="text-xs text-ink-secondary">Escolha uma carta do catálogo para ver seus atributos, bônus, skills e eventos.</p>
          <SupportCardDropdown
            value={compareCard1}
            onChange={selectCard}
            ownedCards={ownedCards}
            allCards={allMasterCards}
          />
        </div>

        {master ? (<>
        <Panel variant="subpanel" className="p-4 space-y-3">
          <div className="flex items-center gap-3.5">
            <SupportCardThumb
              master={master}
              size="lg"
              uncapLevel={effectiveUncap}
              cardLevel={effectiveLevel}
            />
            <div className="min-w-0 flex-1">
              {master?.title && (
                <div className="text-xs text-sakura font-semibold truncate">
                  [{master.title}]
                </div>
              )}
              <div className={`text-lg font-display font-extrabold truncate editorial-accent`}>
                {master?.name}
              </div>
              <div className="text-xs text-ink-secondary flex items-center gap-1.5 flex-wrap mt-0.5">
                {master?.cardType && <SupportTypeIcon type={master.cardType} size="xs" />}
                <Pennant rarity={master?.rarity || 'SR'} size="xs" />
                <span>
                  {master?.cardType} ·{' '}
                  {hasOverride
                    ? `Simulando ${formatUncapLabel(effectiveUncap)}`
                    : owned
                      ? `Seu LB: ${formatUncapLabel(effectiveUncap)}`
                      : 'Simulação MLB'}
                </span>
              </div>
              {(() => {
                const sLinks = getScenarioLinksForCard(master);
                if (!sLinks.length) return null;
                return (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {sLinks.map((lnk) => (
                      <button
                        key={lnk.scenarioId}
                        type="button"
                        onClick={() => onOpenScenarioGuide?.(lnk.scenarioId)}
                        title={`${lnk.scenarioName} (${lnk.roleLabel}): ${lnk.effect}`}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-chip border theme-card-info text-2xs font-extrabold transition-colors ${lnk.badgeClass}`}
                      >
                        <Link2 className="w-3 h-3" />
                        <span>Link: {lnk.scenarioName}</span>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* SELETOR DE VERSÃO (0LB / SEM MLB ATÉ MLB) + COMPARATIVO 0LB vs MLB */}
          <div className="pt-2.5 border-t border-line space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-2xs font-extrabold uppercase text-ink-muted">
                Versão Analisada:
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {owned && (
                  <button
                    type="button"
                    aria-pressed={!hasOverride}
                    onClick={() => setUncapOverride(null)}
                    className={`px-2 py-0.5 rounded-chip border text-2xs font-extrabold transition-colors ${
                      !hasOverride
                        ? 'bg-sky-solid text-sky-on border-sky'
                        : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                    }`}
                  >
                    Meu ({formatUncapLabel(owned.uncapLevel)})
                  </button>
                )}
                {[0, 1, 2, 3, 4].map((lb) => {
                  const isSelectedLb = hasOverride
                    ? uncapOverride === lb
                    : !owned && lb === 4;
                  return (
                    <button
                      key={lb}
                      type="button"
                      aria-pressed={isSelectedLb}
                      onClick={() => setUncapOverride(lb)}
                      className={`px-2 py-0.5 rounded-chip border text-2xs font-mono font-extrabold transition-colors ${
                        isSelectedLb
                          ? 'bg-sky-solid text-sky-on border-sky'
                          : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                      }`}
                    >
                      {lb === 4 ? 'MLB' : `${lb}LB`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1" data-testid="card-initial-stats">
              <div className="text-2xs font-extrabold uppercase text-ink-muted">
                Atributos iniciais da carreira
              </div>
              {INITIAL_STATS.some((stat) => initialStats?.[stat] > 0) ? (
                <InitialStats stats={initialStats} />
              ) : (
                <p className="text-2xs text-ink-secondary">Nenhum bônus inicial neste LB.</p>
              )}
              <p className="text-2xs text-ink-muted">Valores no nível máximo do LB selecionado.</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-2xs">
              <button
                type="button"
                onClick={() => setUncapOverride(0)}
                className={`p-2 rounded-control border text-left transition-colors ${
                  effectiveUncap === 0
                    ? 'bg-surface border-turf shadow-paper'
                    : 'bg-surface/60 border-line hover:border-line-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-extrabold text-ink">0LB (Sem MLB)</span>
                  <span className="font-mono font-black text-ink-secondary tabular-nums">
                    {score0LB} pts
                  </span>
                </div>
                <div className="text-ink-muted font-mono tabular-nums mt-0.5 truncate">
                  Fr {stats0LB.friendshipBonus || 0}% · SP {stats0LB.specialtyRate || 0} · TE{' '}
                  {stats0LB.trainingBonus || 0}% · RB {stats0LB.raceBonus || 0}%
                </div>
              </button>

              <button
                type="button"
                onClick={() => setUncapOverride(4)}
                className={`p-2 rounded-control border text-left transition-colors ${
                  effectiveUncap === 4
                    ? 'bg-surface border-line-strong shadow-paper'
                    : 'bg-surface/60 border-line hover:border-line-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-extrabold editorial-accent">MLB (4LB)</span>
                  <span className="font-mono font-black editorial-accent tabular-nums">
                    {scoreMLB} pts{' '}
                    {scoreMLB > score0LB ? `(+${scoreMLB - score0LB})` : ''}
                  </span>
                </div>
                <div className="text-ink-muted font-mono tabular-nums mt-0.5 truncate">
                  Fr {statsMLB.friendshipBonus || 0}% · SP {statsMLB.specialtyRate || 0} · TE{' '}
                  {statsMLB.trainingBonus || 0}% · RB {statsMLB.raceBonus || 0}%
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs pt-2.5 border-t border-line">
            <div>
              <span className="text-ink-muted font-bold block">
                Friendship
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                {lbStats.friendshipBonus || 0}%
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">
                Special Prio
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                {lbStats.specialtyRate || 0}
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">
                Training Eff
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                {lbStats.trainingBonus || 0}%
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">
                Mood Effect
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                {lbStats.moodEffect || 0}%
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">
                Gauge Inicial
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                {lbStats.initialStatGauge || 0}
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">
                Hint Lv
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                +{lbStats.hintLevelBonus || 0}
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">
                Race Bonus
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                {lbStats.raceBonus || 0}%
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">
                Fan Bonus
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                {lbStats.fanBonus || 0}%
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">
                Stat / SP Bonus
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                {(() => {
                  const entries = Object.entries(lbStats.statBonus || {}).filter(
                    ([, val]) => (Number(val) || 0) > 0
                  );
                  const sp = Number(lbStats.skillPointBonus) || 0;
                  const parts = entries.map(
                    ([st, val]) => `+${val} ${st === 'Wisdom' ? 'Wit' : st}`
                  );
                  if (sp > 0) parts.push(`+${sp} SP`);
                  return parts.length > 0 ? parts.join(' · ') : '—';
                })()}
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">
                Power ({distanceLabel})
              </span>
              <span className="font-black editorial-accent tabular-nums">
                {score} pts
              </span>
            </div>
          </div>
        </Panel>

        {cardEval?.eventEval && (
          <Panel variant="subpanel" className="p-3.5 space-y-2.5" data-testid="card-event-summary">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                <BatteryCharging className="w-4 h-4 editorial-icon shrink-0" />
                <span>Eventos, Energia &amp; RNG da Gold</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`text-2xs font-black px-2 py-0.5 rounded-chip border theme-card-info ${eventToneClass(
                    cardEval.eventEval.tone
                  )}`}
                >
                  {cardEval.eventEval.statusLabel}
                </span>
                {goldBadgeFor(cardEval.eventEval) && (
                  <span
                    className={`text-2xs font-black px-2 py-0.5 rounded-chip border theme-card-info ${
                      goldBadgeFor(cardEval.eventEval).cls
                    }`}
                  >
                    {goldBadgeFor(cardEval.eventEval).label} (
                    {cardEval.eventEval.goldSkillScoreDelta > 0
                      ? `+${cardEval.eventEval.goldSkillScoreDelta}`
                      : cardEval.eventEval.goldSkillScoreDelta}{' '}
                    pts)
                  </span>
                )}
                <span className="text-2xs font-black editorial-accent tabular-nums">
                  {cardEval.eventEval.eventEnergyScore} pts
                </span>
              </div>
            </div>

            {cardEval.goldTradeoff?.worthDespiteRng && (
              <div className="px-2.5 py-2 rounded-control border theme-card-note text-2xs font-bold flex items-start gap-2">
                <Scale className="w-3.5 h-3.5 editorial-icon shrink-0 mt-0.5" />
                <span>
                  Vale colocar na balança: {cardEval.goldTradeoff.verdictNote}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-2xs pt-2 border-t border-line">
              <div>
                <span className="text-ink-muted font-bold block">
                  Pior Perda
                </span>
                <span
                  className={`font-extrabold tabular-nums ${
                    cardEval.eventEval.summary.worstEnergyLoss < 0
                      ? cardEval.eventEval.hasGuaranteedLoss
                        ? 'text-sakura'
                        : 'text-gold-text'
                      : 'text-turf'
                  }`}
                >
                  {cardEval.eventEval.summary.worstEnergyLoss < 0
                    ? `${cardEval.eventEval.summary.worstEnergyLoss} Energia`
                    : '0 (Sem perda)'}
                </span>
              </div>
              <div>
                <span className="text-ink-muted font-bold block">
                  Maior recuperação por evento
                </span>
                <span className="font-extrabold editorial-accent tabular-nums">
                  {cardEval.eventEval.summary.bestEnergyGain > 0
                    ? `Até +${cardEval.eventEval.summary.bestEstimatedEnergyGain} Energy`
                    : 'Sem recuperação em eventos mapeados'}
                </span>
              </div>
              <div>
                <span className="text-ink-muted font-bold block">
                  Humor / Max
                </span>
                <span className="font-extrabold text-ink tabular-nums">
                  {cardEval.eventEval.summary.moodBoostEvents} Humor ·{' '}
                  {cardEval.eventEval.summary.maxEnergyEvents} Max
                </span>
              </div>
            </div>

            {cardEval.eventEval.summary.bestEnergyGain > 0 && (
              <p className="text-2xs text-ink-secondary">
                Maior resultado entre as escolhas (pode depender de RNG), antes do limite de Energy.
                {cardEval.eventEval.passives.eventRecovery > 0 && (
                  <> Base: +{cardEval.eventEval.summary.bestEnergyGain}. Estimativa com Event Recovery no nível máximo do LB.</>
                )}
              </p>
            )}

            {(cardEval.eventEval.passives.energyCostReduction > 0 ||
              cardEval.eventEval.passives.eventRecovery > 0 ||
              cardEval.eventEval.passives.failureProtection > 0 ||
              cardEval.eventEval.passives.witFriendshipRecovery > 0 ||
              cardEval.eventEval.passives.eventEffectiveness > 0) && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {cardEval.eventEval.passives.energyCostReduction > 0 && (
                  <span className="text-2xs font-bold px-2 py-0.5 rounded-chip theme-card-info bg-turf-bg text-turf border border-turf/30">
                    Custo Energia -{cardEval.eventEval.passives.energyCostReduction}%
                  </span>
                )}
                {cardEval.eventEval.passives.eventRecovery > 0 && (
                  <span className="text-2xs font-bold px-2 py-0.5 rounded-chip theme-card-info bg-sky-bg text-sky border border-sky/30">
                    Recup. Evento +{cardEval.eventEval.passives.eventRecovery}%
                  </span>
                )}
                {cardEval.eventEval.passives.failureProtection > 0 && (
                  <span className="text-2xs font-bold px-2 py-0.5 rounded-chip theme-card-info bg-gold-bg text-gold-text border border-gold-solid/40">
                    Prot. Falha {cardEval.eventEval.passives.failureProtection}%
                  </span>
                )}
                {cardEval.eventEval.passives.witFriendshipRecovery > 0 && (
                  <span className="text-2xs font-bold px-2 py-0.5 rounded-chip theme-card-info bg-stat-wit-bg text-stat-wit-text border border-stat-wit-text/30">
                    Wit Recup. +{cardEval.eventEval.passives.witFriendshipRecovery}
                  </span>
                )}
                {cardEval.eventEval.passives.eventEffectiveness > 0 && (
                  <span className="text-2xs font-bold px-2 py-0.5 rounded-chip theme-card-info bg-sakura-bg text-sakura border border-sakura/30">
                    Eficácia Evento +{cardEval.eventEval.passives.eventEffectiveness}%
                  </span>
                )}
              </div>
            )}

            {cardEval.eventEval.highlights.length > 0 && (
              <ul className="space-y-0.5 text-2xs text-ink-secondary">
                {cardEval.eventEval.highlights.slice(0, 3).map((hl) => (
                  <li key={hl} className="flex items-start gap-1.5">
                    <span className="editorial-accent font-bold">
                      •
                    </span>
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {sa && (
          <div className="space-y-3">
            {sa.bestSkill ? (
              <div className="card-skill-entry rounded-card border p-3.5 space-y-1.5" data-featured="true" data-testid="card-best-skill">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xs font-black uppercase tracking-wider px-2 py-0.5 rounded-chip border editorial-badge">
                    Melhor Skill desta Carta ({master?.rarity})
                  </span>
                  <span
                    className={`text-2xs font-black px-2 py-0.5 rounded-chip border theme-soft-pill ${tierStyle(
                      sa.bestSkill.tier
                    )}`}
                  >
                    Tier {sa.bestSkill.tier} · {sa.bestSkill.metaScore} pts
                  </span>
                </div>
                <div className="text-base font-black flex items-center gap-2">
                  <Star className="w-4 h-4 editorial-icon shrink-0" />
                  <span className={`truncate ${sa.bestSkill.isGold ? 'text-gold-text' : 'text-ink'}`}>{sa.bestSkill.skillName}</span>
                </div>
                <div className="text-2xs opacity-90 leading-snug">
                  {sa.bestSkill.reason}
                </div>
                <GametoraSkillDetails
                  skillName={sa.bestSkill.skillName}
                  fallback={sa.bestSkill}
                  compact
                />
                <div className="flex items-center gap-2 text-2xs opacity-85 pt-0.5">
                  <span className="text-sky font-bold">
                    {formatSkillRoleLabel(sa.bestSkill.role)}
                  </span>
                  <span>·</span>
                  <span>Distâncias: {sa.bestSkill.distancesLabel}</span>
                  <span>·</span>
                  <span>Estilos: {sa.bestSkill.stylesLabel}</span>
                </div>
              </div>
            ) : (
              <Panel variant="subpanel" className="p-3 text-xs text-ink-secondary">
                Esta carta (Friend/Group) não possui hints de skills de corrida — seu valor
                vem dos eventos de cenário, energia e bônus de treino.
              </Panel>
            )}

            {sa.rankedSkills.length > 0 && (
              <SectionDrawer
                variant="subpanel"
                defaultOpen={false}
                title="Todas as skills da carta"
                summary={`${sa.compatibleCount}/${sa.totalSkills} compatíveis`}
                accentClass="text-sky"
              >
                <div className="space-y-1.5">
                  {sa.rankedSkills.map((sk) => (
                    <div
                      key={sk.skillName}
                      className="card-skill-entry p-2.5 rounded-control border text-xs space-y-1"
                      data-featured={sk.rank === 1}
                      data-compatible={sk.compatible}
                      data-testid="card-ranked-skill"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-2xs font-black text-ink-muted w-5 shrink-0">
                            #{sk.rank}
                          </span>
                          <span
                            className={`font-bold truncate ${
                              sk.isGold
                                ? 'text-gold-text'
                                : 'text-ink'
                            }`}
                          >
                            {sk.skillName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`text-2xs font-black px-1.5 py-0.5 rounded-chip border theme-soft-pill ${tierStyle(
                              sk.tier
                            )}`}
                          >
                            {sk.tier}
                          </span>
                          <span className="text-2xs font-black text-ink w-12 text-right tabular-nums">
                            {sk.metaScore} pts
                          </span>
                        </div>
                      </div>
                      <GametoraSkillDetails
                        skillName={sk.skillName}
                        fallback={sk}
                        compact
                      />

                      <div className="w-full h-1.5 bg-line rounded-pill overflow-hidden">
                        <div
                          className="card-skill-meter-fill h-full rounded-pill"
                          style={{ width: `${Math.min(100, sk.metaScore)}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-2xs text-ink-secondary">
                        <span>
                          {formatSkillRoleLabel(sk.role)} ·{' '}
                          {sk.compatible
                            ? sk.deltaFromBest === 0
                              ? 'Melhor escolha da carta'
                              : `${sk.deltaFromBest} pts vs #1`
                            : `Fora do filtro (${sk.distancesLabel} / ${sk.stylesLabel})`}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCompareSkillA(sk.skillName);
                            setCompareMode('meta');
                          }}
                          className="editorial-accent hover:underline font-bold shrink-0"
                        >
                          Ver ficha da skill →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </SectionDrawer>
            )}
          </div>
        )}

        {cardEval?.eventEval?.events?.length > 0 && (
          <SectionDrawer
            variant="subpanel"
            defaultOpen={false}
            title="Eventos e escolhas da carta"
            summary={`${cardEval.eventEval.events.length} evento(s)`}
            accentClass="text-turf"
          >
            <div className="space-y-2">
              {cardEval.eventEval.events.map((ev, evIdx) => (
                <div
                  key={`${ev.title}_${evIdx}`}
                  className="p-2.5 rounded-control bg-subsurface border border-line space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink truncate">
                      {ev.title.replace(/\\n/g, ' ')}
                    </span>
                    <span
                      className={`text-2xs font-black px-1.5 py-0.5 rounded-chip border theme-card-info shrink-0 ${
                        ev.kind === 'chain'
                          ? 'bg-gold-bg text-gold-text border-gold-solid/40'
                          : 'bg-surface text-ink-secondary border-line'
                      }`}
                    >
                      {ev.kind === 'chain' ? 'Chain' : 'Comum'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {(ev.choices || []).map((ch, chIdx) => (
                      <div
                        key={`${ev.title}_${chIdx}`}
                        className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1 rounded-control bg-surface border border-line text-2xs"
                      >
                        <span className="font-semibold text-ink-secondary">
                          <span className="font-bold text-ink">
                            {ch.option}
                          </span>
                          {ch.endsChain && (
                            <span className="ml-1.5 text-2xs font-black text-sakura">
                              [Encerra Chain]
                            </span>
                          )}
                          {ch.goldSkills?.length > 0 && (
                            <span className="ml-1.5 text-2xs font-black text-gold-text">
                              ★ {ch.goldSkills.join(', ')}
                            </span>
                          )}
                          {ch.statsSummary ? ` · ${ch.statsSummary}` : ''}
                        </span>
                        <div className="flex flex-wrap justify-end gap-1.5 font-black tabular-nums">
                          {ch.energy !== 0 && (
                            <span
                              className={
                                ch.energy > 0
                                  ? 'text-turf'
                                  : 'text-sakura'
                              }
                            >
                              {ch.energy > 0
                                ? `+${estimateEventEnergy(ch.energy, cardEval.eventEval.passives.eventRecovery)} Energy`
                                : `${ch.energy} Energy`}
                              {ch.energy > 0 && cardEval.eventEval.passives.eventRecovery > 0 && (
                                <span className="text-ink-muted"> (base +{ch.energy})</span>
                              )}
                            </span>
                          )}
                          {ch.maxEnergy > 0 && (
                            <span className="text-sky">
                              +{ch.maxEnergy} Max
                            </span>
                          )}
                          {ch.mood !== 0 && (
                            <span
                              className={
                                ch.mood > 0
                                  ? 'text-gold-text'
                                  : 'text-sakura'
                              }
                            >
                              {ch.mood > 0 ? `+${ch.mood}` : ch.mood} Humor
                            </span>
                          )}
                          {ch.energy === 0 && ch.maxEnergy === 0 && ch.mood === 0 && (
                            <span className="text-ink-muted">
                              Energia neutra
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </SectionDrawer>
        )}
        </>) : <p className="text-xs text-ink-secondary">Selecione uma carta para abrir a ficha.</p>}
      </Panel>

      <SupportCardCatalog
        cards={allMasterCards}
        ownedCards={ownedCards}
        selectedCardId={compareCard1}
        onInspect={(cardId) => {
          selectCard(cardId);
          pickerRef.current?.focus();
        }}
      />
    </div>
  );
}
