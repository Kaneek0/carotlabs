import React, { useState } from 'react';
import { Award, Zap } from 'lucide-react';
import { Panel, formatSkillRoleLabel } from '../ui';
import GameSkillIcon from '../visuals/GameSkillIcon';
import { findSkillIconId } from '../../engine/skills/skillIconCatalog';

export default function BuildSkillsWorkspace({
  activeHarmony,
  roleTabs,
  skillRoleFilter,
  setSkillRoleFilter,
  skillPlan,
  goalMode,
}) {
  const [view, setView] = useState('priority');
  const modes = [
    { id: 'priority', label: 'Prioridades' },
    { id: 'all', label: 'Todas as opções' },
    { id: 'locked', label: 'Awakening bloqueado' },
  ];
  const all = skillPlan?.all || [];
  const selectedList = view === 'priority' ? skillPlan?.priorities || []
    : view === 'locked' ? all.filter((skill) => skill.source === 'locked') : all;
  const filteredSkills = skillRoleFilter === 'ALL' ? selectedList
    : selectedList.filter((skill) => skill.role === skillRoleFilter);
  return (
    <div className="space-y-5">
      {/* LISTA PRIORITÁRIA DE TODAS AS SKILLS */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <Zap className="w-4 h-4 editorial-icon" />
            <span>{goalMode === 'team_trials' ? 'Prioridade de skills para Team Trials' : goalMode === 'parents' ? 'Skills para gerar White Sparks' : 'Prioridade de compra na Carreira'}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {roleTabs.map((role) => (
              <button
                key={role}
                type="button"
                aria-pressed={skillRoleFilter === role} onClick={() => setSkillRoleFilter(role)}
                className="theme-choice px-2.5 py-1 rounded-control text-2xs font-bold border border-line bg-subsurface text-ink-secondary transition-colors"
              >
                {role === 'ALL' ? 'All' : formatSkillRoleLabel(role)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lista de skills">
          {modes.map((mode) => (
            <button key={mode.id} type="button" aria-pressed={view === mode.id}
              onClick={() => { setView(mode.id); setSkillRoleFilter('ALL'); }}
              className="theme-choice min-h-[40px] rounded-control border border-line bg-subsurface px-2.5 text-xs font-bold text-ink-secondary">
              {mode.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-secondary">
          As listas respeitam a distância, a estratégia e a pista da build. As prioridades evitam repetir skills da mesma linha. SP é o custo base, antes dos descontos de Hint.
        </p>
        {skillPlan?.needsRecovery && (
          <Panel variant="subpanel" className="p-2.5 text-xs text-ink-secondary">
            Meta estimada: {skillPlan.staminaTarget} Stamina. A margem está apertada.
            {' '}{skillPlan.recoveryGap ? 'Nenhuma Recovery plenamente compatível nesta build; confira a Stamina ou troque uma carta.'
              : 'Uma opção de Recovery entrou nas prioridades.'}
          </Panel>
        )}
        {filteredSkills.length === 0 ? (
          <Panel variant="subpanel" className="text-xs text-ink-muted p-4 text-center">
            {view === 'priority' ? 'Nenhuma prioridade nesta categoria. Confira Todas as opções.'
              : 'Nenhuma habilidade nesta lista para o deck atual.'}
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredSkills.map((sk) => {
              const tone = sk.sourceType === 'unique' ? 'unique'
                : sk.hasEvolution ? 'evolved' : sk.isGold ? 'gold' : 'normal';

              return (
                <div key={sk.skillName} data-skill-tone={tone} className="build-skill-card min-w-0 rounded-control p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        data-priority={sk.priorityRank}
                        className="build-skill-rank rounded-chip border text-2xs font-black px-1.5 py-0.5 shrink-0"
                      >
                        {sk.priorityRank}
                      </span>
                      <GameSkillIcon iconId={findSkillIconId(sk.skillName)} className="size-6" />
                      <span className="build-skill-name text-xs font-extrabold truncate" title={sk.skillName}>
                        {sk.skillName}
                      </span>
                    </div>
                    <span className="text-2xs font-bold opacity-85 shrink-0">
                      {formatSkillRoleLabel(sk.role)}
                    </span>
                  </div>

                  {sk.evolvedSkill && (
                    <div className="text-2xs font-extrabold uma-skill-evo-label flex items-center gap-1">
                      <GameSkillIcon iconId={findSkillIconId(sk.evolvedSkill.name)} className="size-4" />
                      <span className="truncate">Evolved: {sk.evolvedSkill.name}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-x-2 gap-y-1 text-2xs font-bold">
                    {sk.baseCost != null && <span>{sk.baseCost} SP base</span>}
                    {sk.sourceText && <span>{sk.sourceText}</span>}
                    {goalMode === 'parents' && sk.sparkChance != null && <span>{sk.sparkChance}% base de gerar Spark ao aprender</span>}
                    {goalMode === 'parents' && sk.selectedSpark && <span className="text-sakura">White Spark desejado</span>}
                    {sk.conditionalEvolution && <span>Somente após evoluir: {sk.baseSkillName}</span>}
                  </div>
                  {view === 'priority' && sk.priorityReason && (
                    <div className="text-xs font-bold">{sk.priorityReason}</div>
                  )}
                  <div className="text-2xs opacity-85 leading-snug">{sk.reason}</div>

                  <div className="flex items-center justify-between gap-2 text-2xs pt-0.5">
                    <span className="editorial-accent font-bold truncate">
                      Fonte: {sk.sourceLabel}
                    </span>
                    {sk.sourceType === 'awakening' && !sk.unlocked && (
                      <span className="editorial-badge rounded-chip border px-1.5 py-0.5 font-black shrink-0">
                        Requer Lv{sk.potentialRequired}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {/* MAPA DE GOLD SKILLS DA BUILD */}
      {activeHarmony && (
        <Panel variant="subpanel" className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
              <Award className="w-4 h-4 text-gold-text" />
              <span>Gold Skills Compatíveis da Build</span>
            </div>
            <span className="text-xs font-bold text-ink-secondary">
              {activeHarmony.umaGoldsCount} da Uma · {activeHarmony.guaranteedCardGoldsCount}{' '}
              Garantidas das Cartas · {activeHarmony.rngCardGoldsCount} via RNG
            </span>
          </div>

          {activeHarmony.compatibleGolds.length === 0 ? (
            <div className="text-xs text-ink-secondary">
              Nenhuma Gold Skill compatível encontrada com o deck e o Awakening atuais.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activeHarmony.compatibleGolds.map((g) => (
                <div
                  key={`${g.sourceType}-${g.skillName}`}
                  data-skill-tone={g.isEvolved ? 'evolved' : 'gold'}
                  className="build-skill-card min-w-0 rounded-control px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <GameSkillIcon iconId={findSkillIconId(g.skillName)} className="size-6" />
                    <div className="min-w-0">
                      <div className="build-skill-name font-extrabold truncate" title={g.skillName}>{g.skillName}</div>
                      <div className="text-2xs opacity-85 break-words">
                        {g.sourceLabel} · {formatSkillRoleLabel(g.role)}
                      </div>
                    </div>
                  </div>
                  <span className="text-2xs font-black shrink-0">
                    {g.tier} · {g.isGuaranteed ? 'Garantida' : 'RNG'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

    </div>
  );
}
