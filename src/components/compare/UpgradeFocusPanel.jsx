import AnimatedSelect from '../ui/AnimatedSelect';
import React, { useId } from 'react';
import { ArrowRight, Target } from 'lucide-react';
import { hasUpgradeFocus, UPGRADE_DISTANCES, UPGRADE_STYLES } from '../../engine/upgradeFocus';
import { Button, Panel, formatStatLabel } from '../ui';

const VIEWS = [
  ['overview', 'Prioridades'],
  ['umas', 'Umas'],
  ['owned', 'Minhas cartas'],
  ['missing', 'Fora do inventário'],
];

export default function UpgradeFocusPanel({ focus, onFocusChange, summary, view, onViewChange }) {
  const id = useId();
  const active = hasUpgradeFocus(focus);
  const optionClass = 'min-h-[42px] w-full rounded-control border border-line-strong bg-subsurface px-3 text-sm font-bold text-ink';

  return (
    <Panel accent="theme" className="space-y-4 p-4 sm:p-5" data-testid="upgrade-focus">
      <div className="space-y-1">
        <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide editorial-accent">
          <Target aria-hidden="true" className="h-4 w-4" /> Seu inventário
        </p>
        <h3 className="text-xl font-extrabold text-ink sm:text-2xl">Guia de Upgrades</h3>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Escolha o foco da próxima build. A lista muda com as aptidões das suas Umas,
          as skills que encaixam e os níveis reais das suas cartas.
        </p>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-ink-secondary" htmlFor={id + '-style'}>Estratégia</label>
          <AnimatedSelect id={id + '-style'} className={optionClass} value={focus.style}
            onChange={(event) => onFocusChange({ ...focus, style: event.target.value })}>
            <option value="ALL">Todas as estratégias</option>
            {Object.entries(UPGRADE_STYLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </AnimatedSelect>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-bold text-ink-secondary" htmlFor={id + '-distance'}>Distância</label>
          <AnimatedSelect id={id + '-distance'} className={optionClass} value={focus.distance}
            onChange={(event) => onFocusChange({ ...focus, distance: event.target.value })}>
            <option value="ALL">Todas as distâncias</option>
            {UPGRADE_DISTANCES.map((value) => <option key={value} value={value}>{value}</option>)}
          </AnimatedSelect>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div aria-live="polite" className="min-w-0 space-y-0.5 text-xs text-ink-secondary">
          <p className="font-extrabold editorial-accent" data-testid="upgrade-focus-label">
            {active
              ? [focus.style !== 'ALL' && UPGRADE_STYLES[focus.style], focus.distance !== 'ALL' && focus.distance].filter(Boolean).join(' · ')
              : 'Visão geral do inventário'}
          </p>
          <p>{active
            ? `${summary.matchingUmasCount} de ${summary.ownedUmasCount} Umas com aptidão S, A ou B no foco.`
            : 'Sem filtros: o guia usa o perfil do inventário e o Team Trials quando disponível.'}</p>
        </div>
        {active && <Button size="sm" variant="secondary"
          onClick={() => onFocusChange({ distance: 'ALL', style: 'ALL' })}>Limpar foco</Button>}
      </div>

      <div role="group" aria-label="Tipo de recomendação" className="grid grid-cols-2 gap-1.5 border-t border-line pt-3 sm:grid-cols-4">
        {VIEWS.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={view === value} onClick={() => onViewChange(value)}
            className={'min-h-[40px] rounded-control border px-2 py-1.5 text-xs font-extrabold ' +
              (view === value ? 'editorial-badge' : 'border-line bg-subsurface text-ink-secondary hover:border-line-strong')}>
            {label}
          </button>
        ))}
      </div>
    </Panel>
  );
}

export function UpgradeNextSteps({ guide, focus, onViewChange }) {
  const active = hasUpgradeFocus(focus);
  const uma = guide.umaAwakeningUpgrades.find((item) => (item.relevantLockedSkills ?? item.lockedSkills).length || item.starTarget);
  const card = guide.ownedCardUpgrades.find((item) => item.needsLeveling) ||
    guide.ownedCardUpgrades.find((item) => !item.isMaxed);
  const target = guide.targetCardsToAcquire[0];

  const actions = [
    {
      key: 'umas', label: '1. Escolha quem despertar',
      name: uma?.master?.name,
      note: uma ? (uma.bestLockedGold
        ? `Lv ${uma.bestLockedGold.potentialLevel} libera ${uma.bestLockedGold.skillName} para ${uma.bestDistance} · ${uma.bestStyleLabel}.`
        : uma.recommendationLabel)
        : active && guide.summary.matchingUmasCount === 0
          ? 'Nenhuma Uma com aptidão S, A ou B nos filtros. Tente abrir uma das opções.'
          : 'Sem Despertar pendente compatível. Confira as Umas já prontas.',
      button: 'Ver Umas',
    },
    {
      key: 'owned', label: '2. Aproveite suas cartas',
      name: card?.master?.name,
      note: card ? (card.needsLeveling
        ? `Nível ${card.currentLevel} → ${card.lbCap} sem precisar de outra cópia. ${card.bestSkill?.compatible ? card.bestSkill.skillName + ' é uma opção para o foco.' : formatStatLabel(card.master.cardType) + ' para o treino.'}`
        : 'Já no limite de nível. Compare o ganho de Uncap antes de gastar cópias ou cristais.')
        : 'Nenhuma carta própria com upgrade pendente.',
      button: 'Ver minhas cartas',
    },
    {
      key: 'missing', label: '3. Compare antes de buscar',
      name: target?.master?.name,
      note: target ? (target.reasons[0] || 'Compare o que essa carta faz já em 0LB e no nível que você pretende usar.') : 'Não há cartas adicionais para comparar.',
      button: 'Ver fora do inventário',
    },
  ];

  return (
    <div data-testid="upgrade-plan-overview" className="space-y-2.5">
      <h4 className="text-base font-extrabold text-ink">Por onde começar</h4>
      <div className="grid gap-2.5 md:grid-cols-3">
        {actions.map((action) => (
          <Panel key={action.key} className="min-w-0 flex flex-col items-start gap-2 p-3.5">
            <p className="text-xs font-extrabold editorial-accent">{action.label}</p>
            {action.name && <h5 className="text-base font-extrabold text-ink">{action.name}</h5>}
            <p className="flex-1 text-sm leading-relaxed text-ink-secondary">{action.note}</p>
            <Button size="sm" variant="secondary" onClick={() => onViewChange(action.key)}>
              {action.button} <ArrowRight aria-hidden="true" className="ml-1 h-3.5 w-3.5" />
            </Button>
          </Panel>
        ))}
      </div>
      <p className="text-xs text-ink-muted">
        As prioridades são estimativas, não gastos automáticos. Cartas fora do inventário são referências para comparar ou testar por empréstimo.
      </p>
    </div>
  );
}
