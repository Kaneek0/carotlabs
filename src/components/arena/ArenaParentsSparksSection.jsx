import React from 'react';
import { Sparkles, Star, Layers } from 'lucide-react';
import { UmaAvatar } from '../GameVisuals';
import { getAptitudeBadgeStyle } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Panel, formatSkillRoleLabel } from '../ui';
import { getWhiteSparkName, getWhiteSparkStars } from '../../engine/UmaMoeParentHelper';

function ParentUsageBadge({ usage, fallback = null }) {
  if (!usage || !usage.sampleSize) {
    return fallback ? <span className="text-2xs font-semibold text-ink-muted">{fallback}</span> : null;
  }
  const percent = usage.percent.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return (
    <span className="theme-soft-pill editorial-accent border rounded-chip text-2xs font-bold px-2 py-0.5"
      title="Proporção das builds do recorte em que esta versão da Uma aparece como Parent direto; não é taxa de vitória.">
      Uso observado: {usage.count}/{usage.sampleSize} ({percent}%)
    </span>
  );
}

export default function ArenaParentsSparksSection({ selectedArenaSlot, selectedArenaMaster }) {
  if (!selectedArenaSlot?.guide) return null;
  const parentMeta = selectedArenaSlot.guide.parentMeta;
  const observedAlternatives = (selectedArenaSlot.guide.alternativeParents || [])
    .filter((p) => p.recommendationSource === 'observed' && p.observedUsage).slice(0, 4);

  return (
    <>
      <SectionDrawer
        variant="inline"
        defaultOpen={false}
        icon={<Layers className="w-4 h-4 editorial-accent" />}
        title={`Quais Parents Utilizar para ${selectedArenaMaster.name}`}
        subtitle="Recomendação de Parents e Ultimates para esta divisão e estratégia"
        summary={
          (selectedArenaSlot.guide.parents || []).map((p) => p.uma.name).join(' + ') || 'Ver pais'
        }
        accentClass="editorial-accent"
      >
        <div className="space-y-3">
          {parentMeta && (
            <Panel variant="subpanel" className="p-3.5 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold editorial-accent">
                  {parentMeta.scope === 'editorial' ? 'Referência editorial' : 'Meta da comunidade · Top 100 Global'}
                </span>
                {(parentMeta.scope === 'editorial' ? parentMeta.editorialSourceUrl : parentMeta.sourceUrl) && (
                  <a href={parentMeta.scope === 'editorial' ? parentMeta.editorialSourceUrl : parentMeta.sourceUrl}
                    target="_blank" rel="noreferrer" className="editorial-accent text-2xs font-bold underline">
                    Fonte: {parentMeta.scope === 'editorial' ? 'uma.guide' : 'umas.gg'}
                  </a>
                )}
              </div>
              <div className="text-2xs font-bold text-ink">
                {parentMeta.scopeLabel}
                {parentMeta.knownBuilds > 0 && (
                  <> · {parentMeta.knownBuilds.toLocaleString('pt-BR')} builds com Parents identificados</>
                )}
              </div>
              {parentMeta.scope !== 'editorial' && parentMeta.term && <div className="text-2xs text-ink-muted">Semana de {parentMeta.term.split('-').reverse().join('/')}</div>}
              {parentMeta.sampleNote && <p className="text-2xs text-ink-secondary leading-snug">{parentMeta.sampleNote}</p>}
              {parentMeta.borrowWarning && <p className="text-2xs font-semibold text-gold-text">{parentMeta.borrowWarning}</p>}
            </Panel>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(selectedArenaSlot.guide.parents || []).map((par, index) => (
              <div
                key={`${par.slotLabel}-${par.uma.id}`}
                className={`p-3.5 rounded-card border space-y-2.5 ${
                  par.owned
                    ? 'theme-arena-positive'
                    : 'bg-subsurface border-line'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <UmaAvatar
                      master={par.uma}
                      size="sm"
                      starLevel={par.ownedInstance?.starUnlock || 3}
                    />
                    <div className="min-w-0">
                      <div className="text-2xs font-black uppercase editorial-accent">
                        Parent {index + 1} · {par.savedParent?.source === 'owned' ? 'Legado próprio cadastrado'
                          : par.savedParent?.source === 'friend' ? 'Empréstimo cadastrado'
                            : par.owned ? 'Uma no inventário · treinar Parent' : 'Empréstimo sugerido'}
                      </div>
                      <div className="text-sm font-extrabold text-ink truncate">
                        {par.uma.name}
                        {par.uma.title ? (
                          <span className="text-2xs text-sakura font-semibold ml-1.5">
                            [{par.uma.title}]
                          </span>
                        ) : null}
                      </div>
                      <div className="text-2xs text-gold-text font-bold line-clamp-2 break-words">
                        {par.recommendInherited === false ? 'Unique do Parent' : 'Ultimate recomendada'}: {par.uniqueSkillName}
                      </div>
                    </div>
                  </div>
                </div>

                {parentMeta && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ParentUsageBadge usage={par.observedUsage} fallback="Referência editorial" />
                  </div>
                )}
                <div className="text-xs text-sky bg-surface border border-line rounded-control px-3 py-1.5 font-semibold">
                  Sparks neste Parent: {par.sparksToCarry}
                </div>

                {par.savedParent && (
                  <div className="text-2xs bg-surface border border-line editorial-accent rounded-control px-3 py-1.5 font-bold flex flex-wrap items-center gap-1.5">
                    <span>
                      Seu cadastro (
                      {par.savedParent.source === 'friend' ? 'Empréstimo' : 'Meu Legado'}):
                    </span>
                    <span>
                      {par.savedParent.blueSummaryLabel ||
                        `${par.savedParent.blueStars}★ ${par.savedParent.blueStat === 'Wisdom' ? 'Wit' : par.savedParent.blueStat}`}{' '}
                      ·{' '}
                      {par.savedParent.pinkSummaryLabel ||
                        `${par.savedParent.pinkStars}★ ${par.savedParent.pinkAptitude}`}
                    </span>
                    {Array.isArray(par.savedParent.legacyOrigin) &&
                      par.savedParent.legacyOrigin.length > 0 && (
                        <span className="text-2xs font-semibold editorial-accent">
                          (Avós:{' '}
                          {par.savedParent.legacyOrigin
                            .map((g) => g.uma?.name)
                            .filter(Boolean)
                            .join(' + ')}
                          )
                        </span>
                      )}
                  </div>
                )}

                <div className="text-2xs text-ink-secondary leading-snug">{par.reason}</div>
              </div>
            ))}
          </div>

          {observedAlternatives.length > 0 && (
            <Panel variant="subpanel" className="p-3.5 space-y-2">
              <div className="text-xs font-extrabold editorial-accent">Outros Parents usados no meta</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {observedAlternatives.map((alt) => (
                  <div key={alt.umaId} className="flex items-start gap-2.5 bg-surface border border-line rounded-control p-2.5">
                    <UmaAvatar master={alt.umaMaster} size="xs" starLevel={alt.ownedInstance?.starUnlock || 3} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-extrabold text-ink break-words">
                        {alt.umaName} {alt.umaTitle && <span className="text-2xs text-ink-secondary">[{alt.umaTitle}]</span>}
                      </div>
                      <div className="text-2xs text-ink-secondary break-words">{alt.uniqueSkillName} · {alt.ownedByUser ? 'Uma no inventário' : 'Ver empréstimo'}</div>
                      <div className="flex flex-wrap gap-1"><ParentUsageBadge usage={alt.observedUsage} /></div>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {selectedArenaSlot.guide.savedParentsMatch?.length > 0 && (
            <div className="bg-subsurface border border-line rounded-card p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold editorial-accent">
                Seus Parentes Cadastrados Compatíveis (Inventário):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedArenaSlot.guide.savedParentsMatch.map((sp) => (
                  <div
                    key={sp.id}
                    className="bg-surface border border-line rounded-control p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <UmaAvatar master={sp.uma} size="xs" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-ink truncate">{sp.uma.name}</div>
                          <div className="text-2xs text-ink-secondary break-words">
                            {sp.source === 'friend' ? 'Empréstimo' : 'Meu Legado'} · Afinidade +
                            {sp.aff2ToTarget}
                            {sp.lineageAffinity?.grandparentBonus > 0
                              ? ` (+${sp.lineageAffinity.grandparentBonus} Avós)`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <span className="text-2xs font-black editorial-accent shrink-0">
                        Score {sp.matchScore}
                      </span>
                    </div>
                    {parentMeta && sp.observedUsage && (
                      <div className="flex flex-wrap items-center gap-1">
                        <ParentUsageBadge usage={sp.observedUsage} />
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1 text-2xs font-bold">
                      <span className="px-1.5 py-0.5 rounded-chip theme-soft-pill border text-sky">
                        {sp.blueSummaryLabel || `${sp.blueStars}★ ${sp.blueStat === 'Wisdom' ? 'Wit' : sp.blueStat}`}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-chip theme-soft-pill border text-sakura">
                        {sp.pinkSummaryLabel || `${sp.pinkStars}★ ${sp.pinkAptitude}`}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-chip theme-soft-pill border text-gold-text">
                        {sp.uniqueStars}★ Unique
                      </span>
                    </div>
                    {Array.isArray(sp.legacyOrigin) && sp.legacyOrigin.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 text-2xs editorial-accent bg-subsurface border border-line rounded-control px-2 py-1">
                        <span className="font-black uppercase text-2xs editorial-accent mr-0.5">
                          Avós:
                        </span>
                        {sp.legacyOrigin.map((gp, gpIdx) => (
                          <span key={`${gp.umaId}-${gpIdx}`} className="font-semibold">
                            {gpIdx > 0 ? '· ' : ''}
                            {gp.uma?.name || gp.umaId} ({gp.blueStars}★ {gp.blueStat === 'Wisdom' ? 'Wit' : gp.blueStat}
                            {Array.isArray(gp.whiteSparks) && gp.whiteSparks.length > 0
                              ? ` · ${gp.whiteSparks.length} White`
                              : ''}
                            )
                          </span>
                        ))}
                      </div>
                    )}
                    {Array.isArray(sp.whiteSparks) && sp.whiteSparks.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {sp.whiteSparks.map((ws) => {
                          const wsName = getWhiteSparkName(ws);
                          const wsStars = getWhiteSparkStars(ws);
                          if (!wsName) return null;
                          const matched = sp.matchedWhiteSparks?.includes(wsName);
                          const parts = [];
                          if (ws?.ownStars > 0) parts.push(`${ws.ownStars}★ Pai`);
                          if (ws?.gp1Stars > 0) parts.push(`${ws.gp1Stars}★ Avô 1`);
                          if (ws?.gp2Stars > 0) parts.push(`${ws.gp2Stars}★ Avô 2`);
                          return (
                            <span
                              key={wsName}
                              title={parts.length > 0 ? parts.join(' + ') : undefined}
                              className={`text-2xs px-1.5 py-0.5 rounded-chip border font-semibold ${
                                matched
                                  ? 'theme-soft-pill editorial-accent'
                                  : 'bg-subsurface border-line text-ink-secondary'
                              }`}
                            >
                              <strong className="text-gold-text">{wsStars}★</strong> {wsName}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedArenaSlot.guide.ownedBackupParents?.length > 0 && (
            <Panel variant="subpanel" className="p-3.5 space-y-2">
              <div className="text-xs font-bold text-ink-secondary">
                Opções do seu inventário com boa afinidade para usar como Parent:
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedArenaSlot.guide.ownedBackupParents.map((bp) => (
                  <div
                    key={bp.uma.id}
                    className="flex items-center gap-2 bg-surface border border-line rounded-control px-2.5 py-1.5 text-xs"
                  >
                    <UmaAvatar
                      master={bp.uma}
                      size="xs"
                      starLevel={bp.instance.starUnlock}
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-ink truncate">{bp.uma.name}</div>
                      <div className="text-2xs text-ink-secondary break-words">
                        {bp.uniqueSkillName} · Afinidade +{bp.aff2ToTarget} · Fit {bp.affinityScore}%
                      </div>
                      {parentMeta && bp.observedUsage && <ParentUsageBadge usage={bp.observedUsage} />}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      </SectionDrawer>

      {/* SPARKS PARA OBTER */}
      <SectionDrawer
        variant="inline"
        defaultOpen={false}
        icon={<Sparkles className="w-4 h-4 text-sky" />}
        title="Sparks para Obter (Azuis · Rosas · Brancos)"
        subtitle="Configuração recomendada nos pais e avós durante as inspirações"
        summary={selectedArenaSlot.guide.sparkPlan.blue.starsLayout}
        accentClass="text-sky"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="bg-subsurface border border-line rounded-card p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase text-sky">
                Sparks Azuis (Atributos)
              </span>
              <span className="text-2xs font-black px-2 py-0.5 rounded-chip theme-soft-pill text-sky border">
                {selectedArenaSlot.guide.sparkPlan.blue.starsLayout}
              </span>
            </div>
            <div className="text-sm font-extrabold text-ink">
              {selectedArenaSlot.guide.sparkPlan.blue.summary}
            </div>
            <p className="text-2xs text-ink-secondary leading-relaxed">
              {selectedArenaSlot.guide.sparkPlan.blue.reason}
            </p>
          </div>

          <div className="bg-subsurface border border-line rounded-card p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase text-sakura">
                Sparks Rosas (Aptidão)
              </span>
              <span className="text-2xs font-bold px-2 py-0.5 rounded-chip theme-soft-pill text-sakura border">
                {selectedArenaSlot.guide.sparkPlan.pink.hasUrgentFix
                  ? 'Correção Necessária'
                  : 'Busca Rank S'}
              </span>
            </div>
            <div className="text-sm font-extrabold text-ink">
              {selectedArenaSlot.guide.sparkPlan.pink.priorityTarget}
            </div>
            <div className="text-2xs text-sakura font-bold">
              Meta: {selectedArenaSlot.guide.sparkPlan.pink.starsNeeded}
            </div>
            <div className="space-y-1 pt-1 border-t border-line">
              {selectedArenaSlot.guide.sparkPlan.pink.items.map((pk) => (
                <div
                  key={pk.category}
                  className="flex items-center justify-between text-2xs gap-2"
                >
                  <span className="text-ink-secondary">
                    {pk.category}: <strong>{pk.target}</strong>
                  </span>
                  <span
                    className={`build-aptitude-badge font-black px-1.5 py-0.5 rounded-chip border ${getAptitudeBadgeStyle(
                      pk.currentRank
                    )}`}
                  >
                    {pk.currentRank} → {pk.targetRank}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Panel variant="subpanel" className="p-3.5 space-y-2">
            <div className="text-xs font-black uppercase text-ink">
              Sparks Brancos (Skills &amp; Cenário)
            </div>
            <div className="space-y-1.5">
              {selectedArenaSlot.guide.sparkPlan.white.skills.map((ws) => (
                <div
                  key={ws.name}
                  className="bg-surface border border-line rounded-control px-2.5 py-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xs font-bold text-ink">{ws.name}</span>
                    <span
                      className={`text-2xs font-bold px-1.5 py-0.5 rounded-chip ${
                        ws.inDeckOrUma
                          ? 'theme-soft-pill text-sky'
                          : 'theme-soft-pill text-gold-text'
                      }`}
                    >
                      {ws.inDeckOrUma ? 'Desconto SP' : 'Faltando no Deck'}
                    </span>
                  </div>
                  <div className="text-2xs text-ink-secondary leading-snug mt-0.5">{ws.note}</div>
                </div>
              ))}
            </div>
            <div className="pt-1 border-t border-line space-y-0.5">
              {selectedArenaSlot.guide.sparkPlan.white.scenarioAndRaces.map((sr) => (
                <div key={sr} className="text-2xs editorial-accent font-semibold">
                  · {sr}
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </SectionDrawer>

      {/* ULTIMATES HERDADAS NECESSÁRIAS */}
      <SectionDrawer
        variant="inline"
        defaultOpen={false}
        icon={<Star className="w-4 h-4 text-gold-text fill-gold-solid" />}
        title={`Ultimates Herdadas Recomendadas (${selectedArenaSlot.guide.styleLabel} · ${selectedArenaSlot.distance})`}
        subtitle="Skills únicas para herdar dos pais durante as inspirações da run"
        summary={`${(selectedArenaSlot.guide.inheritedUltimates || []).length} ultimates`}
        accentClass="text-gold-text"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(selectedArenaSlot.guide.inheritedUltimates || []).map((ult) => (
            <div
              key={ult.umaId}
              data-skill-tone={ult.priority === 'Essencial' ? 'gold' : 'normal'}
              className="build-skill-card rounded-card p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UmaAvatar
                    master={ult.umaMaster}
                    size="xs"
                    starLevel={ult.ownedInstance?.starUnlock || 3}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-black build-skill-name truncate">{ult.uniqueSkillName}</div>
                    <div className="text-2xs text-ink-secondary break-words">
                      De: <strong>{ult.umaName}</strong> · {formatSkillRoleLabel(ult.role)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className={`text-2xs font-black px-2 py-0.5 rounded-chip ${
                      ult.priority === 'Essencial'
                        ? 'theme-soft-pill text-gold-text border'
                        : ult.priority === 'Alta'
                          ? 'editorial-badge border'
                          : 'bg-surface border border-line text-ink-secondary'
                    }`}
                  >
                    {ult.priority}
                  </span>
                  <span
                    className={`text-2xs font-bold ${
                      ult.ownedByUser ? 'editorial-accent' : 'text-ink-secondary'
                    }`}
                  >
                    {ult.ownedByUser ? 'Você possui' : 'Via Empréstimo'}
                  </span>
                </div>
              </div>
              {parentMeta && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <ParentUsageBadge usage={ult.observedUsage} fallback="Referência editorial" />
                  {ult.observedUsage?.inheritedSkillCount != null && ult.observedUsage?.inheritedSkillName && (
                    <span className="text-2xs text-ink-secondary">
                      Skill herdada comprada: {ult.observedUsage.inheritedSkillCount}/{ult.observedUsage.count} builds com este Parent
                    </span>
                  )}
                </div>
              )}
              <p className="text-2xs text-ink-secondary leading-snug">{ult.reason}</p>
            </div>
          ))}
        </div>
      </SectionDrawer>
    </>
  );
}
