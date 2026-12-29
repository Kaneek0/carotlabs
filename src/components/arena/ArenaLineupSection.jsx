import AnimatedSelect from '../ui/AnimatedSelect';
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeftRight, RotateCcw, Search, TrendingUp, X } from 'lucide-react';
import { UmaAvatar } from '../GameVisuals';
import { getAptitudeBadgeStyle } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Panel } from '../ui';

const SWAP_FILTERS = [
  { id: 'ALL', label: 'Todas' },
  { id: 'RESERVE', label: 'Reservas' },
  { id: 'APT_A', label: 'Aptidão A+' },
];

const APT_SCORE = { S: 7, A: 6, B: 5, C: 4, D: 3, E: 2, F: 1, G: 0 };

export default function ArenaLineupSection({
  repo,
  engine,
  ownedUmas,
  divisionSections,
  arenaTeam,
  isArenaOptimizing = false,
  selectedArenaSlot,
  setArenaSelectedUmaId,
  arenaStyleOverrides,
  styleOptions,
  styleLabelMap,
  handleSetArenaUmaStyle,
  handleApplyAllArenaStyles,
  slotOverrides = {},
  handleSwapArenaSlotUma,
  handleResetArenaSlotOverride,
  bestUmasRanking,
  arenaDetailRef,
  selectedGuideNode,
}) {
  const [swapTarget, setSwapTarget] = useState(null); // { divisionKey, slotIndex, currentUmaId }
  const [swapSearch, setSwapSearch] = useState('');
  const [swapFilter, setSwapFilter] = useState('ALL');
  const [divisionKey, setDivisionKey] = useState(null);
  const [manualSetup, setManualSetup] = useState(false);
  const [guideUmaId, setGuideUmaId] = useState(null);
  const activeDivision = divisionSections.find((sec) => sec.key === divisionKey) ||
    divisionSections.find((sec) => arenaTeam?.divisions?.[sec.key]?.length > 0) || divisionSections[0];
  const activeSlots = arenaTeam?.divisions?.[activeDivision.key] || [];
  const nextOpenSlot = [1, 2, 3].find((slotIndex) => !activeSlots.some((s) => s.slotIndex === slotIndex));
  const guideOpen = guideUmaId != null && selectedArenaSlot?.umaInstance.umaId === guideUmaId;
  const openGuide = (umaId) => {
    setGuideUmaId(umaId);
    setArenaSelectedUmaId(umaId);
    requestAnimationFrame(() => arenaDetailRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }));
  };

  useEffect(() => {
    if (!swapTarget) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSwapTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [swapTarget]);

  const assignedMapByUmaId = useMemo(() => {
    const map = new Map();
    divisionSections.forEach((sec) => {
      const slots = arenaTeam?.divisions?.[sec.key] || [];
      slots.forEach((s) => {
        map.set(s.umaInstance.umaId, {
          divisionKey: sec.key,
          divisionTitle: sec.title,
          slotIndex: s.slotIndex,
        });
      });
    });
    return map;
  }, [divisionSections, arenaTeam]);

  const activeSwapDivision = useMemo(
    () => (swapTarget ? divisionSections.find((s) => s.key === swapTarget.divisionKey) || null : null),
    [swapTarget, divisionSections]
  );

  const swapCandidates = useMemo(() => {
    if (!swapTarget || !activeSwapDivision) return [];
    const q = swapSearch.trim().toLowerCase();

    return (ownedUmas || [])
      .map((umaInst) => {
        const master = repo.getUma(umaInst.umaId);
        if (!master) return null;
        const surfRank = master.surfaceAptitude?.[activeSwapDivision.surface] || 'G';
        const distRank = master.distanceAptitude?.[activeSwapDivision.distance] || 'G';
        const overrideStyle = arenaStyleOverrides[umaInst.umaId];
        const bestStyle =
          overrideStyle && overrideStyle !== 'AUTO'
            ? overrideStyle
            : Object.entries(master.styleAptitude || {}).sort(
                (a, b) => (APT_SCORE[b[1]] || 0) - (APT_SCORE[a[1]] || 0)
              )[0]?.[0] || 'PaceChaser';
        const suitability = engine?.calculateUmaSuitability
          ? Math.round(
              engine.calculateUmaSuitability(
                umaInst,
                activeSwapDivision.surface,
                activeSwapDivision.distance,
                bestStyle
              )
            )
          : Math.round(((APT_SCORE[surfRank] || 0) + (APT_SCORE[distRank] || 0)) * 7);
        const assigned = assignedMapByUmaId.get(umaInst.umaId) || null;
        const isCurrent = swapTarget.currentUmaId === umaInst.umaId;
        const isGoodApt = (APT_SCORE[surfRank] || 0) >= 6 && (APT_SCORE[distRank] || 0) >= 6;
        return {
          umaInst,
          master,
          surfRank,
          distRank,
          bestStyle,
          suitability,
          assigned,
          isCurrent,
          isGoodApt,
        };
      })
      .filter(Boolean)
      .filter((c) => {
        if (swapFilter === 'RESERVE' && c.assigned && !c.isCurrent) return false;
        if (swapFilter === 'APT_A' && !c.isGoodApt) return false;
        if (q && !c.master.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
        if (b.suitability !== a.suitability) return b.suitability - a.suitability;
        return a.master.name.localeCompare(b.master.name);
      });
  }, [
    swapTarget,
    activeSwapDivision,
    swapSearch,
    swapFilter,
    ownedUmas,
    repo,
    arenaStyleOverrides,
    engine,
    assignedMapByUmaId,
  ]);

  const topCandidateIds = useMemo(() => {
    const ranked = swapCandidates
      .filter((c) => !c.isCurrent && c.isGoodApt)
      .slice(0, 3);
    const map = new Map();
    ranked.forEach((c, idx) => map.set(c.umaInst.umaId, idx + 1));
    return map;
  }, [swapCandidates]);

  const openSwapForSlot = (divisionKey, slotIndex, currentUmaId = null) => {
    setSwapTarget({ divisionKey, slotIndex, currentUmaId });
    setSwapSearch('');
    setSwapFilter('ALL');
  };
  const customStyleCount = ownedUmas.filter((u) => Boolean(arenaStyleOverrides[u.umaId])).length;
  const manualTeamStyleControl = (
    <div className="space-y-2" data-testid="arena-team-style-control">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-xs font-extrabold text-ink">Posição de corrida para todo o time</span>
        <span className="text-2xs font-bold text-ink-secondary">
          {customStyleCount > 0
            ? customStyleCount + ' personalizada' + (customStyleCount > 1 ? 's' : '')
            : 'Auto (Otimizado)'}
        </span>
      </div>
      <div role="group" aria-label="Posição de corrida para todo o time" className="flex flex-wrap items-center gap-1.5">
        <button type="button" aria-pressed={customStyleCount === 0}
          data-theme-selected={customStyleCount === 0}
          onClick={() => handleApplyAllArenaStyles('AUTO')}
          className="min-h-[40px] px-3 py-1.5 rounded-control text-2xs font-bold border bg-subsurface border-line text-ink-secondary build-accent-hover transition-colors">
          Auto (Otimizado)
        </button>
        {styleOptions.map((opt) => {
          const allMatch = ownedUmas.length > 0 && ownedUmas.every((u) => arenaStyleOverrides[u.umaId] === opt.id);
          return (
            <button key={opt.id} type="button" aria-pressed={allMatch} data-theme-selected={allMatch}
              disabled={ownedUmas.length === 0}
              onClick={() => handleApplyAllArenaStyles(opt.id)}
              className="min-h-[40px] px-3 py-1.5 rounded-control text-2xs font-bold border bg-subsurface border-line text-ink-secondary build-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {opt.label}
            </button>
          );
        })}
      </div>
      <p className="text-2xs text-ink-muted">Aplica a todas as Umas do inventário. Para ajustar só uma, abra o guia dela.</p>
    </div>
  );
  const styleRecommendation = arenaTeam?.trainingStyleRecommendation;
  const recommendedStyle = !isArenaOptimizing ? styleRecommendation?.best : null;
  const example = recommendedStyle?.examples?.[0];
  const teamStyleControl = (
    <div className="rounded-control border p-3 space-y-2 theme-arena-positive" data-testid="arena-team-style-recommendation" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-2xs font-extrabold text-ink-secondary uppercase">
            <TrendingUp className="w-4 h-4 editorial-icon shrink-0" aria-hidden="true" />
            Dica de treino · posição recomendada
          </div>
          {recommendedStyle && (
            <div className="text-lg font-black editorial-accent" data-testid="arena-recommended-style">
              {styleLabelMap[recommendedStyle.style]}
            </div>
          )}
        </div>
        {recommendedStyle && (
          <span className="rounded-chip border editorial-badge px-2 py-0.5 text-2xs font-bold">Seu inventário</span>
        )}
      </div>
      {isArenaOptimizing ? (
        <p className="text-xs text-ink-secondary">Analisando Umas e cartas do inventário…</p>
      ) : !styleRecommendation ? (
        <p className="text-xs text-ink-secondary">A recomendação será exibida após avaliar o inventário. Se necessário, use Otimizar Time.</p>
      ) : recommendedStyle ? (
        <>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-secondary">
            <span><strong className="text-ink">{recommendedStyle.readyCount}</strong> Umas com aptidões A/S</span>
            <span><strong className="text-ink">{recommendedStyle.divisionCount}/5</strong> divisões compatíveis</span>
            <span><strong className="text-ink">{Math.round(recommendedStyle.cardScore).toLocaleString('pt-BR')} pts</strong> de força média das cartas</span>
          </div>
          {recommendedStyle.examples?.length > 0 && (
            <p className="text-2xs text-ink-secondary">Exemplos de Umas: <strong className="text-ink">{recommendedStyle.examples.map((u) => u.name).join(' · ')}</strong></p>
          )}
          {example?.cards?.length > 0 && (
            <p className="text-2xs text-ink-secondary">Cartas próprias de destaque para {example.name} ({example.surface} · {example.distance}): <strong className="text-ink">{example.cards.map((c) => c.name).join(' · ')}</strong></p>
          )}
          {example?.cardCount < 5 && (
            <p className="text-2xs text-gold-text">Amostra com menos de 5 cartas próprias elegíveis no exemplo.</p>
          )}
          <p className="text-2xs text-ink-muted">Prioridade de treino considerando aptidões, cobertura de divisões e força/sinergia de até 5 cartas próprias. A dica não altera a seleção: mantenha posições variadas em cada divisão e ajuste cada Uma no guia.</p>
        </>
      ) : (
        <p className="text-xs text-ink-secondary">{styleRecommendation.reason === 'inventory'
          ? 'Cadastre Umas e cartas para receber a recomendação.'
          : 'Ainda não há uma combinação de aptidões A/S e cartas próprias compatíveis suficiente para recomendar uma posição.'}</p>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* POP-UP DE TROCA DE CAVALINHA POR DISTÂNCIA */}
      {swapTarget &&
        activeSwapDivision &&
        handleSwapArenaSlotUma &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Trocar Cavalinha — ${activeSwapDivision.title}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSwapTarget(null);
            }}
            className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-[60]"
          >
            <div className="bg-surface border border-line-strong border-t-4 border-t-[var(--panel-trim)] rounded-card max-w-4xl w-full max-h-[88dvh] flex flex-col overflow-hidden shadow-paper">
            <div className="p-3.5 sm:p-4 border-b border-line space-y-2.5 shrink-0">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h4 className="text-sm sm:text-base font-display font-extrabold text-ink flex items-center gap-1.5">
                    <ArrowLeftRight className="w-4 h-4 editorial-icon shrink-0" />
                    <span>
                      {swapTarget.currentUmaId
                        ? `Trocar Cavalinha — ${activeSwapDivision.title} · Vaga #${swapTarget.slotIndex}`
                        : `Escalar Cavalinha — ${activeSwapDivision.title} · Vaga #${swapTarget.slotIndex}`}
                    </span>
                  </h4>
                  <p className="text-xs text-ink-secondary">
                    Ordenado por afinidade com {activeSwapDivision.title} ({swapCandidates.length}{' '}
                    {swapCandidates.length === 1 ? 'cavalinha' : 'cavalinhas'}). Escolher uma
                    cavalinha já escalada faz permuta automática entre as duas vagas.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {slotOverrides[`${swapTarget.divisionKey}:${swapTarget.slotIndex}`] &&
                    handleResetArenaSlotOverride && (
                      <button
                        type="button"
                        onClick={() => {
                          handleResetArenaSlotOverride(swapTarget.divisionKey, swapTarget.slotIndex);
                          setSwapTarget(null);
                        }}
                        className="px-2.5 py-1.5 rounded-control bg-subsurface border border-line hover:border-sakura text-2xs font-bold text-ink-secondary hover:text-ink inline-flex items-center gap-1 transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restaurar vaga</span>
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => setSwapTarget(null)}
                    aria-label="Fechar pop-up de troca de cavalinha"
                    title="Fechar (Esc)"
                    className="min-h-[36px] min-w-[36px] rounded-control bg-subsurface border border-line-strong hover:border-line text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={swapSearch}
                    onChange={(e) => setSwapSearch(e.target.value)}
                    placeholder="Buscar cavalinha do inventário..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-control bg-subsurface border border-line text-xs text-ink placeholder:text-ink-muted focus:border-line-strong focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {SWAP_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={swapFilter === f.id} onClick={() => setSwapFilter(f.id)}
                      className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                        swapFilter === f.id
                          ? 'editorial-badge border-line-strong'
                          : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 overflow-y-auto flex-1">
              {swapCandidates.length === 0 ? (
                <div className="py-8 text-center text-xs text-ink-muted">
                  Nenhuma cavalinha encontrada com este filtro.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {swapCandidates.map((cand) => {
                    const topRank = topCandidateIds.get(cand.umaInst.umaId) || 0;
                    const isBestPick = topRank === 1;
                    const isTopRecommended = topRank > 1;
                    return (
                      <div
                        key={cand.umaInst.umaId}
                        className={`rounded-card border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                          cand.isCurrent
                            ? 'border-line-strong bg-surface'
                            : isBestPick
                              ? 'border-line-strong bg-surface-hover'
                              : isTopRecommended
                                ? 'border-line bg-surface'
                                : 'border-line bg-subsurface hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <UmaAvatar
                            master={cand.master}
                            size="xs"
                            starLevel={cand.umaInst.starUnlock}
                            potentialLevel={cand.umaInst.potentialLevel}
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="text-xs font-extrabold text-ink truncate"
                                title={cand.master.name}
                              >
                                {cand.master.name}
                              </span>
                              {isBestPick && (
                                <span className="px-1.5 py-0.5 rounded-chip editorial-accent bg-surface text-2xs font-black whitespace-nowrap shrink-0">
                                  ★ Melhor
                                </span>
                              )}
                              {isTopRecommended && (
                                <span className="px-1.5 py-0.5 rounded-chip bg-surface editorial-accent text-2xs font-extrabold whitespace-nowrap shrink-0">
                                  Top #{topRank}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1 text-2xs">
                              <span
                                className={`px-1.5 py-0.5 rounded-chip border font-bold leading-none ${getAptitudeBadgeStyle(
                                  cand.surfRank
                                )}`}
                              >
                                {activeSwapDivision.surface} {cand.surfRank}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-chip border font-bold leading-none ${getAptitudeBadgeStyle(
                                  cand.distRank
                                )}`}
                              >
                                {activeSwapDivision.distance} {cand.distRank}
                              </span>
                              <span className="px-1.5 py-0.5 rounded-chip bg-surface editorial-accent font-extrabold tabular-nums leading-none">
                                Afinidade {cand.suitability}%
                              </span>
                            </div>
                            <div className="text-2xs text-ink-muted truncate">
                              {cand.isCurrent
                                ? 'Escalado nesta vaga'
                                : cand.assigned
                                  ? `Em ${cand.assigned.divisionTitle} (#${cand.assigned.slotIndex})`
                                  : 'Reserva disponível'}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {cand.isCurrent ? (
                            <span className="px-2.5 py-1 rounded-pill border border-line bg-subsurface text-2xs font-extrabold editorial-accent whitespace-nowrap">
                              Atual
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                handleSwapArenaSlotUma(
                                  swapTarget.divisionKey,
                                  swapTarget.slotIndex,
                                  cand.umaInst.umaId
                                );
                                setSwapTarget(null);
                              }}
                              className={`px-3 py-1 rounded-pill text-2xs font-extrabold transition-opacity hover:opacity-90 whitespace-nowrap ${
                                cand.assigned
                                  ? 'bg-surface border border-line-strong editorial-accent'
                                  : 'bg-[var(--theme-accent)] text-[var(--theme-accent-on)]'
                              }`}
                              title={
                                cand.assigned
                                  ? `Permutar com ${cand.assigned.divisionTitle} #${cand.assigned.slotIndex}`
                                  : `Escalar em ${activeSwapDivision.title} #${swapTarget.slotIndex}`
                              }
                            >
                              {cand.assigned ? 'Permutar' : 'Usar'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>,
          document.body
        )}


      {arenaTeam || manualSetup ? (
        <Panel className="p-3 sm:p-4 space-y-3" data-testid="arena-lineup-focus">
          {manualTeamStyleControl}
          {teamStyleControl}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Divisão da escalação">
            {divisionSections.map((sec) => {
              const count = arenaTeam?.divisions?.[sec.key]?.length || 0;
              const label = sec.surface === 'Dirt' ? 'Dirt' : sec.distance;
              return (
                <button key={sec.key} type="button" aria-pressed={activeDivision.key === sec.key}
                  onClick={() => { setDivisionKey(sec.key); setGuideUmaId(null); }}
                  className={`min-h-[40px] rounded-control border px-2.5 text-xs font-bold ${activeDivision.key === sec.key
                    ? 'border-turf bg-turf-bg text-turf' : 'border-line bg-subsurface text-ink-secondary'}`}>
                  {label} <span className="ml-0.5 font-mono opacity-75">{count}/3</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-line pt-3">
            <h3 className="font-extrabold text-sm text-ink">{activeDivision.title}</h3>
            <span className="text-xs text-ink-secondary">{activeSlots.length}/3 vagas</span>
          </div>
          <ul className="divide-y divide-line">
            {activeSlots.map((slot) => {
              const umaId = slot.umaInstance.umaId;
              const master = repo.getUma(umaId);
              return (
                <li key={slot.slotIndex} className="flex items-center gap-2 py-2 min-w-0">
                  <button type="button" onClick={() => openGuide(umaId)}
                    aria-label={'Ver guia de ' + (master?.name || umaId)}
                    aria-expanded={guideUmaId === umaId}
                    className="flex flex-1 items-center gap-2 text-left min-w-0 min-h-[40px] rounded-control hover:bg-subsurface">
                    <UmaAvatar master={master} size="xs" starLevel={slot.umaInstance.starUnlock}
                      potentialLevel={slot.umaInstance.potentialLevel} />
                    <span className="min-w-0">
                      <span className="block text-sm font-extrabold text-ink truncate">{master?.name || umaId}</span>
                      <span className="block text-2xs text-ink-secondary">
                        {styleLabelMap[slot.assignedStyle] || slot.assignedStyle}{slot.isStyleOverridden ? ' · Manual' : ''}
                      </span>
                    </span>
                  </button>
                  {handleSwapArenaSlotUma && (
                    <button type="button" onClick={() => openSwapForSlot(activeDivision.key, slot.slotIndex, umaId)}
                      aria-label={'Trocar cavalinha da vaga #' + slot.slotIndex + ' de ' + activeDivision.title}
                      className="min-h-[40px] rounded-control border border-line px-2.5 text-xs font-bold text-ink-secondary hover:border-turf">
                      Trocar
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {activeSlots.length === 0 && <p className="text-xs text-ink-secondary">Nenhuma Uma escalada nesta divisão.</p>}
          {handleSwapArenaSlotUma && nextOpenSlot && ownedUmas.length > 0 && (
            <button type="button" onClick={() => openSwapForSlot(activeDivision.key, nextOpenSlot)}
              className="min-h-[40px] w-full rounded-control border border-dashed border-line-strong text-xs font-bold text-ink-secondary hover:border-turf">
              Escalar Uma na vaga {nextOpenSlot}
            </button>
          )}
        </Panel>
      ) : (
        <Panel variant="subpanel" className="px-4 py-4 text-xs text-ink-secondary space-y-2">
          {manualTeamStyleControl}
          {teamStyleControl}
          <p>Clique em <strong className="text-ink">Otimizar Time</strong> para montar uma escalação usando seu inventário.</p>
          {ownedUmas.length > 0 && (
            <button type="button" onClick={() => setManualSetup(true)}
              className="min-h-[40px] rounded-control border border-line px-3 font-bold text-ink-secondary hover:border-turf">
              Montar manualmente
            </button>
          )}
        </Panel>
      )}

      {guideOpen && (
        <div className="space-y-2" data-testid="arena-open-guide">
          <div className="flex justify-end">
            <button type="button" onClick={() => setGuideUmaId(null)}
              className="min-h-[40px] rounded-control border border-line px-3 text-xs font-bold text-ink-secondary">
              Fechar guia
            </button>
          </div>
          {selectedGuideNode}
        </div>
      )}

      {/* RANKING GERAL DAS SUAS CAVALINHAS */}
      {bestUmasRanking.length > 0 && (
        <SectionDrawer
          variant="panel"
          defaultOpen={false}
          title="Ranking do seu inventário"
          subtitle="Todas as Umas do seu inventário ordenadas pelo potencial de pontos na Arena"
          summary={`${bestUmasRanking.length} Umas`}
          accentClass="text-sakura"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {bestUmasRanking.map((item, idx) => {
              const currentOverride = arenaStyleOverrides[item.umaInstance.umaId] || 'AUTO';
              const isSelected =
                guideOpen && guideUmaId === item.umaInstance.umaId;
              return (
                <div
                  key={item.umaInstance.umaId}
                  className={`arena-inventory-rank-card p-2.5 rounded-control border space-y-1.5 transition-colors duration-150 ${
                    isSelected
                      ? 'bg-sakura-bg border-sakura theme-arena-selected'
                      : item.assignedSlot
                        ? 'theme-arena-positive'
                        : 'bg-subsurface border-line'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => openGuide(item.umaInstance.umaId)}
                    className="w-full text-left flex items-center justify-between gap-2.5 rounded-control cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-black text-ink-muted w-5 shrink-0">
                        #{idx + 1}
                      </span>
                      <UmaAvatar
                        master={item.master}
                        size="xs"
                        starLevel={item.umaInstance.starUnlock}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-ink truncate">
                          {item.master.name}
                        </div>
                        <div className="text-2xs text-ink-secondary break-words">
                          {item.assignedSlot
                            ? `Escalado: ${item.assignedSlot.divisionLabel}`
                            : `Reserva · Melhor: ${item.bestDivision.label}`}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-2xs font-black px-2 py-0.5 rounded-chip shrink-0 ${
                        item.assignedSlot
                          ? 'bg-surface text-turf border border-turf editorial-badge'
                          : 'bg-surface text-ink-secondary border border-line'
                      }`}
                    >
                      {item.suitability}%
                    </span>
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-line">
                    <span className="text-2xs text-ink-secondary font-bold shrink-0">
                      Posição:
                    </span>
                    <AnimatedSelect
                      value={currentOverride}
                      onChange={(e) => {
                        handleSetArenaUmaStyle(item.umaInstance.umaId, e.target.value);
                        setArenaSelectedUmaId(item.umaInstance.umaId);
                      }}
                      aria-label={`Posição de ${item.master.name}`}
                      className="px-2 py-1 text-2xs font-bold focus:border-[var(--theme-accent)] w-full max-w-[180px]"
                    >
                      <option value="AUTO">
                        Auto ({styleLabelMap[item.bestStyle] || item.bestStyle})
                      </option>
                      {styleOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label} (Apt {item.master?.styleAptitude?.[opt.id] || 'G'})
                        </option>
                      ))}
                    </AnimatedSelect>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionDrawer>
      )}
    </div>
  );
}
