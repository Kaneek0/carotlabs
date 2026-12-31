import React, { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import bundledSnapshot from '../../data/team_trials_global_usage.json';
import { buildObservedUmaTiers, buildSupportCardTiers } from '../../engine/metaTierLists';
import { useInventoryPagination } from '../../hooks/useInventoryPagination';
import { SupportCardThumb, SupportTypeIcon, UmaAvatar } from '../GameVisuals';
import { formatUncapLabel } from '../gameVisualHelpers';
import InventoryPagination from '../inventory/InventoryPagination';
import { Button, Panel, Pennant, Select } from '../ui';
import MetaSkillsPanel from './MetaSkillsPanel';
import CommunitySupportUsage from './CommunitySupportUsage';
import { tierStyle } from './compareStyles';

const TABS = [['skills', 'Skills'], ['cards', 'Cartas'], ['umas', 'Umas']];
const TYPES = [['Speed', 'Speed'], ['Stamina', 'Stamina'], ['Power', 'Power'], ['Guts', 'Guts'],
  ['Wisdom', 'Wit'], ['Friend', 'Friend'], ['Group', 'Group']];
const DIVISIONS = [
  ['turfShort', 'Turf · Sprint'], ['turfMile', 'Turf · Mile'], ['turfMedium', 'Turf · Medium'],
  ['turfLong', 'Turf · Long'], ['dirt', 'Dirt · Mile'],
];

function TierBadge({ tier }) {
  return <span className={`rounded-chip border px-1.5 py-0.5 text-2xs font-black ${tierStyle(tier)}`}>Tier {tier}</span>;
}

function Title({ children }) {
  return <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
    <Trophy className="size-4 shrink-0 editorial-icon" aria-hidden="true" />{children}
  </h3>;
}

function SupportTierList({ engine, allMasterCards, compareDistance, compareStyle, onInspectCardInCompare }) {
  const [type, setType] = useState('Speed');
  const [limitBreak, setLimitBreak] = useState(4);
  const entries = useMemo(() => buildSupportCardTiers(engine, allMasterCards, {
    cardType: type, distance: compareDistance, style: compareStyle, limitBreak,
  }), [engine, allMasterCards, type, compareDistance, compareStyle, limitBreak]);
  const pagination = useInventoryPagination(entries, JSON.stringify([type, limitBreak, compareDistance, compareStyle]));

  return (
    <Panel accent="theme" className="p-3 sm:p-5 space-y-3 min-w-0">
      <div className="space-y-1">
        <Title>Tier List de Cartas</Title>
        <p className="text-xs text-ink-secondary">
          Ranking técnico do CarotLabs: treino, skills e eventos. Compare cartas do mesmo tipo, no mesmo Limit Break. A distância e a estratégia acima alteram a ordem. A sinergia com uma Uma e seu deck é avaliada no Simulador; não é popularidade.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Select aria-label="Tipo de carta na Tier List" value={type} className="w-auto text-xs"
          onChange={(event) => setType(event.target.value)}>
          {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Select aria-label="Limit Break na Tier List de cartas" value={limitBreak} className="w-auto text-xs"
          onChange={(event) => setLimitBreak(Number(event.target.value))}>
          {[0, 1, 2, 3, 4].map((lb) => <option key={lb} value={lb}>{formatUncapLabel(lb)}</option>)}
        </Select>
      </div>
      {entries.length ? <>
        <InventoryPagination label="cartas na Tier List" pagination={pagination} />
        <ol aria-label="Ranking técnico de cartas" start={pagination.start + 1} className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {pagination.items.map((row) => (
            <li key={row.cardId} className="min-w-0">
              <Panel variant="subpanel" className="h-full p-2.5 flex flex-col justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <SupportCardThumb master={row.master} size="sm" uncapLevel={limitBreak} />
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-sm font-extrabold text-ink break-words">#{row.rank} {row.master.name}</h4>
                    {row.master.title && <p className="text-2xs text-ink-secondary break-words">{row.master.title}</p>}
                    <div className="flex flex-wrap items-center gap-1.5 text-2xs font-bold">
                      <Pennant rarity={row.master.rarity} size="xs" />
                      <SupportTypeIcon type={row.master.cardType} size="xs" />
                      <TierBadge tier={row.tier} />
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button type="button" size="xs" variant="tertiary"
                    aria-label={'Analisar carta: ' + row.master.name + ', posição ' + row.rank}
                    onClick={() => onInspectCardInCompare(row.cardId)}>Analisar carta</Button>
                </div>

              </Panel>
            </li>
          ))}
        </ol>
        <InventoryPagination label="cartas na Tier List" pagination={pagination} bottom />
      </> : <p role="status" className="text-xs text-ink-secondary">Nenhuma carta disponível neste tipo.</p>}
    </Panel>
  );
}

function UmaTierList({ repo }) {
  const snapshot = repo.getDataSnapshot?.('teamTrialsGlobalUsage', bundledSnapshot) || bundledSnapshot;
  const [division, setDivision] = useState('turfShort');
  const entries = useMemo(() => buildObservedUmaTiers(repo, snapshot, division), [repo, snapshot, division]);
  const pagination = useInventoryPagination(entries, division);
  const period = snapshot.weeks?.length ? snapshot.termStart.split('-').reverse().join('/') + ' a ' + snapshot.term.split('-').reverse().join('/') : snapshot.term.split('-').reverse().join('/');
  const omitted = (snapshot.divisions[division] || []).length - entries.length;
  return (
    <Panel accent="theme" className="p-3 sm:p-5 space-y-3 min-w-0">
      <div className="space-y-1">
        <Title>Tier List de Umas</Title>
        <p className="text-xs text-ink-secondary">
          Team Trials Global · {snapshot.teams} equipes-semana · {snapshot.weeks?.length || 1} semanas do Top 100 oficial ({period}).
          {' '}<a href={snapshot.sourceUrl} target="_blank" rel="noreferrer" className="underline editorial-accent">Fonte: umas.gg</a>
        </p>
        <p className="text-xs text-ink-secondary">
          A mesma equipe pode aparecer em várias semanas; não é um ranking de 600 jogadores distintos. Ranking por presença de cada versão na divisão (não taxa de vitória ou Champions Meeting).
          {snapshot.distinctTrainers ? ' ' + snapshot.distinctTrainers + ' treinadores distintos na coleta.' : ''} Versões sem presença registrada não recebem nota.
          {omitted > 0 && ' ' + omitted + ' versões observadas ainda não constam no catálogo local.'}
        </p>
        <p className="text-2xs text-ink-muted">Faixas de presença em relação à líder da lista: SS ≥ 95%, S ≥ 85%, A ≥ 70%, B ≥ 55%, C abaixo de 55%.</p>
      </div>
      <div role="group" aria-label="Divisão de Team Trials" className="flex flex-wrap gap-1.5">
        {DIVISIONS.map(([id, label]) => <Button key={id} type="button" size="sm" variant="tertiary" className="theme-choice"
          aria-pressed={division === id} onClick={() => setDivision(id)}>{label}</Button>)}
      </div>
      <InventoryPagination label="Umas na Tier List" pagination={pagination} />
      <ol start={pagination.start + 1} aria-label="Umas por frequência de uso" className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {pagination.items.map((row) => <li key={row.umaId} className="min-w-0">
          <Panel variant="subpanel" className="h-full flex items-center gap-2 p-2.5 min-w-0">
            <UmaAvatar master={row.master} size="sm" />
            <div className="min-w-0 space-y-1">
              <h4 className="text-sm font-extrabold text-ink break-words">#{row.rank} {row.master.name}</h4>
              {row.master.title && <p className="text-2xs text-ink-secondary break-words">{row.master.title}</p>}
              <div className="flex flex-wrap items-center gap-1.5 text-2xs text-ink-secondary">
                <TierBadge tier={row.tier} />
                <strong className="tabular-nums">{row.teams}/{snapshot.teams} equipes-semana · {(row.teams / snapshot.teams * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</strong>
                {row.style && <span>Estilo mais usado: {row.style}{row.styleCount != null ? ' (' + row.styleCount + '/' + row.teams + ')' : ''}</span>}
              </div>
            </div>
          </Panel>
        </li>)}
      </ol>
      <InventoryPagination label="Umas na Tier List" pagination={pagination} bottom />
      {!entries.length && <p role="status" className="text-xs text-ink-secondary">Sem dados nesta divisão.</p>}
    </Panel>
  );
}

export default function MetaTierList({ tierMode, setTierMode, cardTierMode, setCardTierMode, ...props }) {
  return (
    <div className="min-w-0 space-y-4">
      <Panel accent="theme" className="p-3 sm:p-4">
        <div role="group" aria-label="Categoria da Tier List do Meta" className="flex flex-wrap gap-2">
          {TABS.map(([id, label]) => <Button key={id} type="button" size="sm" variant="tertiary" className="theme-choice"
            aria-pressed={tierMode === id} onClick={() => setTierMode(id)}>{label}</Button>)}
        </div>
      </Panel>
      {tierMode === 'cards' ? (<>
        <div role="group" aria-label="Visão da Tier List de Cartas" className="flex flex-wrap gap-2">
          {[['usage', 'Mais usadas'], ['technical', 'Ranking técnico']].map(([key, label]) => (
            <Button key={key} type="button" size="sm" variant="tertiary" className="theme-choice"
              aria-pressed={cardTierMode === key} onClick={() => setCardTierMode(key)}>{label}</Button>
          ))}
        </div>
        {cardTierMode === 'usage' ? <CommunitySupportUsage {...props} /> : <SupportTierList {...props} />}
      </>)
        : tierMode === 'umas' ? <UmaTierList {...props} />
          : <MetaSkillsPanel {...props} viewMode="tierlist" />}
    </div>
  );
}
