import React from 'react';
import {
  UmaAvatar,
  SupportCardThumb,
  SupportTypeIcon,
  SupportCardStatsStrip,
} from '../GameVisuals';
import SectionDrawer from '../SectionDrawer';
import { getSupportCardLevel } from '../gameVisualHelpers';
import { Panel } from '../ui';
import { describeCardSynergy, describeDeckSynergy, synergyToneClass } from '../../engine/synergyPresentation';

const MATCH_STATUS_BADGE = {
  exact_mlb: {
    label: 'Igual ao Meta (MLB)',
    cls: 'bg-turf-bg text-turf border-turf editorial-badge',
  },
  exact_low_lb: {
    label: 'Mesma Carta (Falta LB)',
    cls: 'bg-sky-bg text-sky border-sky',
  },
  in_deck_mlb: {
    label: 'Meta no Deck (MLB)',
    cls: 'bg-turf-bg text-turf border-turf editorial-badge',
  },
  in_deck_low_lb: {
    label: 'Meta no Deck (Falta LB)',
    cls: 'bg-sky-bg text-sky border-sky',
  },
  rental_match: {
    label: 'Empréstimo MLB Meta',
    cls: 'bg-stat-group-bg text-stat-group-text border-stat-group-text/40',
  },
  owned_not_used: {
    label: 'Você tem no Inventário',
    cls: 'bg-gold-bg text-gold-text border-gold-solid theme-arena-reference theme-warning-copy',
  },
  different: {
    label: 'Alternativa do Inventário',
    cls: 'bg-subsurface text-ink-secondary border-line',
  },
};

export default function ArenaMetaCompareTab({
  repo,
  arenaScenarioId,
  divisionComparisons,
  activeMetaDiv,
  setArenaMetaDivKey,
  metaCardsComparison,
  styleLabelMap,
}) {
  const contextFor = (division, slot = division?.mySlots?.[0]) => ({
    repo, scenarioId: arenaScenarioId, distance: division?.distance,
    surface: division?.surface, style: slot?.assignedStyle || division?.metaUmas?.[0]?.assignedStyle,
    uma: slot?.umaInstance?.umaId ? repo.getUma(slot.umaInstance.umaId) : division?.metaUmas?.[0]?.uma,
    goalMode: 'team_trials',
  });
  const deckFit = (division, slot) => describeDeckSynergy(slot, contextFor(division, slot));
  return (
    <div className="space-y-6">
      <Panel scenarioId={arenaScenarioId} accent="scenario" className="p-3 sm:p-5 space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-ink">
            Meu Deck &amp; Build vs {activeMetaDiv?.sourceLabel || 'Referência ideal do app'} (por Divisão)
          </h3>
          <p className="text-xs text-ink-secondary">
            Compare suas cavalinhas, deck de cartas que você possui e skills contra a build de
            referência (SSR MLB) em cada uma das 5 divisões.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {divisionComparisons.map((divComp) => {
            const isActive = activeMetaDiv?.key === divComp.key;
            return (
              <button
                key={divComp.key}
                type="button"
                data-theme-selected={isActive}
                onClick={() => setArenaMetaDivKey(divComp.key)}
                className={`p-3 rounded-control border text-left transition-all space-y-1.5 ${
                  isActive
                    ? 'bg-sakura-bg border-sakura shadow-paper'
                    : 'bg-subsurface border-line hover:border-line-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-ink truncate">{divComp.label}</span>
                  <span className="text-2xs font-black font-mono text-sakura editorial-accent shrink-0 tabular-nums">
                    {divComp.mySlots[0]?.metaComparison?.matchedMetaCardsCount ?? 0}/6 cartas
                  </span>
                </div>
                <div className="text-2xs text-ink-secondary flex justify-between font-semibold">
                  <span>{divComp.mySlots.length ? '1ª Uma: ' + deckFit(divComp, divComp.mySlots[0]).label : 'Sem deck'}</span>
                  <span>{divComp.slotsCount}/3 Umas</span>
                </div>
              </button>
            );
          })}
        </div>

        {activeMetaDiv && (
          <div className="space-y-5 pt-3 border-t border-line">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Panel variant="subpanel" className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-sky uppercase editorial-accent">
                    Sua Build Atual ({activeMetaDiv.label})
                  </span>
                  <span className="text-xs font-black text-ink tabular-nums">
                    {activeMetaDiv.mySlots.length}/3 Umas
                  </span>
                </div>
                <div className="text-xs text-ink-secondary">
                  Formato do Deck:{' '}
                  <strong className="text-ink">{activeMetaDiv.myPrimaryRatio}</strong>
                </div>
                <div className="space-y-1.5">
                  {activeMetaDiv.mySlots.length === 0 ? (
                    <div className="text-xs text-ink-muted py-2">
                      Nenhuma cavalinha sua alocada nesta divisão.
                    </div>
                  ) : (
                    activeMetaDiv.mySlots.map((sl) => {
                      const m = repo.getUma(sl.umaInstance.umaId);
                      return (
                        <div
                          key={sl.slotIndex}
                          className="flex flex-wrap items-center justify-between gap-2 bg-surface border border-line rounded-control px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <UmaAvatar
                              master={m}
                              size="xs"
                              starLevel={sl.umaInstance.starUnlock}
                            />
                            <span className="font-bold text-ink truncate">{m?.name}</span>
                            <span className="text-2xs text-ink-secondary">
                              ({styleLabelMap[sl.assignedStyle] || sl.assignedStyle})
                            </span>
                          </div>
                          <span className="text-2xs font-extrabold text-turf editorial-accent shrink-0">
                            Afinidade {sl.suitabilityScore}% · Sinergia {deckFit(activeMetaDiv, sl).label}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </Panel>

              <div className="bg-gold-bg border border-gold-solid rounded-card p-4 space-y-3 theme-arena-reference">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-gold-text uppercase theme-warning-copy">
                    {activeMetaDiv.sourceLabel || 'Referência ideal do app'} ({activeMetaDiv.label})
                  </span>
                  <span className="text-xs font-black text-gold-text tabular-nums theme-warning-copy">
                    {activeMetaDiv.metaDeck.length} cartas
                  </span>
                </div>
                <div className="text-xs text-gold-text theme-warning-copy">
                  Formato Meta: <strong>{activeMetaDiv.metaRatio}</strong>
                </div>
                <div className="space-y-1.5">
                  {activeMetaDiv.metaUmas.map((mu, idx) => (
                    <div
                      key={mu.uma.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-surface border border-gold-solid rounded-control px-2.5 py-1.5 text-xs theme-arena-inner-reference"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-2xs font-black text-gold-text">#{idx + 1}</span>
                        <UmaAvatar master={mu.uma} size="xs" starLevel={5} />
                        <span className="font-bold text-ink truncate">{mu.uma.name}</span>
                        <span className="text-2xs text-ink-secondary">
                          ({styleLabelMap[mu.assignedStyle] || mu.assignedStyle})
                        </span>
                      </div>
                      <span className="text-2xs font-extrabold text-gold-text theme-warning-copy shrink-0">
                        Afinidade {mu.suitability}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <SectionDrawer
              variant="inline"
              defaultOpen={true}
              title="Comparação Slot a Slot: Meu Deck vs Deck Meta MLB"
              summary={
                activeMetaDiv.mySlots[0]?.metaComparison
                  ? `${activeMetaDiv.mySlots[0].metaComparison.matchedMetaCardsCount}/6 cartas meta`
                  : null
              }
              accentClass="text-sakura"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(
                  activeMetaDiv.mySlots[0]?.metaComparison?.slotBySlot ||
                  activeMetaDiv.metaDeck.map((mc, idx) => ({
                    slotIndex: idx + 1,
                    myCard: null,
                    metaCard: {
                      ...mc,
                      master: repo.getSupportCard(mc.cardId),
                    },
                    matchStatus: 'different',
                  }))
                ).map((pair) => {
                  const badge = MATCH_STATUS_BADGE[pair.matchStatus] || MATCH_STATUS_BADGE.different;
                  const context = contextFor(activeMetaDiv);
                  const myFit = pair.myCard?.master ? describeCardSynergy(pair.myCard, context) : null;
                  const metaFit = pair.metaCard?.master ? describeCardSynergy(pair.metaCard, context) : null;
                  return (
                    <Panel key={pair.slotIndex} variant="subpanel" className="p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-2xs font-black text-ink-muted">
                          SLOT {pair.slotIndex}
                        </span>
                        <span
                          className={`text-2xs font-bold px-2 py-0.5 rounded-chip border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 items-center">
                        <div className="bg-surface border border-line rounded-control p-2 flex items-center gap-2 min-w-0">
                          {pair.myCard?.master ? (
                            <>
                              <SupportCardThumb
                                master={pair.myCard.master}
                                size="xs"
                                uncapLevel={
                                  pair.myCard.uncapLevel ??
                                  (pair.myCard.isRental ? 4 : undefined)
                                }
                                cardLevel={pair.myCard.cardLevel}
                              />
                              <div className="min-w-0">
                                <div className="text-2xs font-black text-sky uppercase editorial-accent">
                                  Sua Carta
                                </div>
                                <div className="text-xs font-bold text-ink truncate">
                                  {pair.myCard.master.name}
                                </div>
                                <div className="text-2xs text-ink-secondary">
                                  {pair.myCard.isRental
                                    ? 'Empréstimo MLB'
                                    : (() => {
                                        const { level, lbCap } = getSupportCardLevel(
                                          pair.myCard.master?.rarity || 'SR',
                                          pair.myCard.uncapLevel,
                                          pair.myCard.cardLevel
                                        );
                                        const lbLabel =
                                          pair.myCard.uncapLevel === 4
                                            ? 'MLB'
                                            : `${pair.myCard.uncapLevel}LB`;
                                        return level < lbCap ? `${lbLabel} Lv${level}` : lbLabel;
                                      })()}{' '}
                                  {myFit && myFit.label !== 'Sem perfil' && <span className={synergyToneClass(myFit.tone)}> · Sinergia {myFit.label}</span>}
                                </div>
                                {myFit?.reason && <p className="text-2xs text-ink-secondary break-words">{myFit.reason}</p>}
                              </div>
                            </>
                          ) : (
                            <div className="text-2xs text-ink-muted">Sem carta</div>
                          )}
                        </div>

                        <div className="bg-gold-bg border border-gold-solid rounded-control p-2 flex items-center gap-2 min-w-0 theme-arena-reference">
                          {pair.metaCard?.master && (
                            <>
                              <SupportCardThumb
                                master={pair.metaCard.master}
                                size="xs"
                                uncapLevel={4}
                              />
                              <div className="min-w-0">
                                <div className="text-2xs font-black text-gold-text uppercase theme-warning-copy">
                                  Meta MLB
                                </div>
                                <div className="text-xs font-bold text-ink truncate">
                                  {pair.metaCard.master.name}
                                </div>
                                <div className="text-2xs text-gold-text">
                                  {pair.metaCard.master.cardType}
                                  {metaFit && metaFit.label !== 'Sem perfil' && <span className={synergyToneClass(metaFit.tone)}> · Sinergia {metaFit.label}</span>}
                                </div>
                                {metaFit?.reason && <p className="text-2xs text-ink-secondary break-words">{metaFit.reason}</p>}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </Panel>
                  );
                })}
              </div>
            </SectionDrawer>

            {activeMetaDiv.mySlots[0]?.metaComparison && (
              <SectionDrawer
                variant="inline"
                defaultOpen={false}
                title="Skills Meta (Entregues vs Faltando)"
                summary={`${activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.length} cobertas · ${activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.length} faltando`}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-turf-bg border border-turf rounded-card p-3.5 space-y-2 theme-arena-positive">
                    <div className="text-xs font-extrabold text-turf uppercase editorial-accent">
                      Skills Meta que sua Build já entrega (
                      {activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.length === 0 ? (
                        <span className="text-xs text-ink-secondary">
                          Nenhuma skill meta em comum ainda.
                        </span>
                      ) : (
                        activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.map((sk) => (
                          <span
                            key={sk.skillName}
                            className="text-2xs px-2 py-0.5 rounded-control bg-surface text-turf border border-turf font-bold"
                          >
                            {sk.skillName}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="bg-gold-bg border border-gold-solid rounded-card p-3.5 space-y-2 theme-arena-reference">
                    <div className="text-xs font-extrabold text-gold-text uppercase theme-warning-copy">
                      Skills Meta Faltando na Divisão (
                      {activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.length === 0 ? (
                        <span className="text-xs text-turf font-semibold">
                          Você cobre todas as principais skills meta desta divisão!
                        </span>
                      ) : (
                        activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.map((sk) => (
                          <span
                            key={sk.skillName}
                            className="text-2xs px-2 py-0.5 rounded-control bg-surface text-gold-text border border-gold-solid font-bold"
                          >
                            {sk.skillName}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </SectionDrawer>
            )}
          </div>
        )}
      </Panel>

      <SectionDrawer
        variant="panel"
        defaultOpen={false}
        title={`Minhas Cartas vs Cartas Meta do Team Trials (${metaCardsComparison.length})`}
        subtitle="Compare as cartas SSR mais usadas no Meta com as do seu inventário"
        summary={`${metaCardsComparison.length} cartas`}
        accentClass="text-sky"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {metaCardsComparison.map((mc) => {
            const statusMeta =
              mc.status === 'exact_mlb'
                ? {
                    text: 'Você tem (MLB)',
                    cls: 'bg-turf-bg text-turf border-turf editorial-badge',
                  }
                : mc.status === 'exact_low_lb'
                  ? {
                      text: `Você tem (${mc.exactOwned.uncapLevel}LB vs MLB)`,
                      cls: 'bg-sky-bg text-sky border-sky',
                    }
                  : mc.status === 'alt_rarity'
                    ? {
                        text: `Versão ${mc.sameCharAlternative?.master?.rarity} no Inventário`,
                        cls: 'bg-gold-bg text-gold-text border-gold-solid theme-arena-reference theme-warning-copy',
                      }
                    : {
                        text: 'Não possui (Use Empréstimo)',
                        cls: 'bg-sakura-bg text-sakura border-sakura',
                      };

            return (
              <Panel key={mc.cardId} variant="subpanel" className="p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <SupportCardThumb master={mc.master} size="sm" uncapLevel={4} />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-ink line-clamp-2 break-words sm:truncate">
                        {mc.master.name}
                      </div>
                      <div className="text-2xs text-ink-secondary flex items-center gap-1.5">
                        <SupportTypeIcon type={mc.master.cardType} size="2xs" />
                        <span>
                          {mc.master.cardType} ·{' '}
                          {mc.divisionsCount}{' '}
                          {mc.divisionsCount === 1 ? 'divisão' : 'divisões'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-2xs font-bold px-2 py-0.5 rounded-chip border shrink-0 ${statusMeta.cls}`}
                  >
                    {statusMeta.text}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 bg-surface border border-line rounded-control px-3 py-2 text-xs">
                  <span className="text-ink-secondary">
                    Sua melhor opção ({mc.master.cardType}):
                  </span>
                  {mc.exactOwned ? (
                    <span className="font-bold text-turf">
                      {mc.master.name} (
                      {mc.exactOwned.uncapLevel === 4 ? 'MLB' : `${mc.exactOwned.uncapLevel}LB`})
                    </span>
                  ) : mc.bestOwnedAlternative ? (
                    <span className="font-bold text-sky truncate">
                      {mc.bestOwnedAlternative.master.name} (
                      {mc.bestOwnedAlternative.uncapLevel === 4
                        ? 'MLB'
                        : `${mc.bestOwnedAlternative.uncapLevel}LB`}
                      )
                    </span>
                  ) : (
                    <span className="font-bold text-sakura">
                      Sem carta {mc.master.cardType} no inventário
                    </span>
                  )}
                </div>

                <SupportCardStatsStrip master={mc.master} uncapLevel={4} variant="chips" />

                <div className="flex flex-wrap gap-1">
                  {mc.divisions.map((d) => (
                    <span
                      key={d}
                      className="text-2xs px-2 py-0.5 rounded-chip bg-sakura-bg text-sakura border border-sakura font-bold"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </Panel>
            );
          })}
        </div>
      </SectionDrawer>
    </div>
  );
}
