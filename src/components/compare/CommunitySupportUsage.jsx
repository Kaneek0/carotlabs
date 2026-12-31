import React, { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import bundledSnapshot from '../../data/community_support_usage.json';
import { buildCommunitySupportRows } from '../../engine/metaTierLists';
import { useInventoryPagination } from '../../hooks/useInventoryPagination';
import { SupportCardThumb, SupportTypeIcon } from '../GameVisuals';
import InventoryPagination from '../inventory/InventoryPagination';
import { Button, Panel, Pennant, Select } from '../ui';

const SCENARIOS = [
  ['all', 'Todos os cenários'], ['5', 'Grand Masters'], ['3', 'Our Grand Concert'],
  ['4', 'TS Climax'], ['2', 'Unity Cup'], ['1', 'URA Finale'],
];
const NUMBER = new Intl.NumberFormat('pt-BR');
const SHARE = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 });
const date = (stamp) => stamp.slice(0, 10).split('-').reverse().join('/');

export default function CommunitySupportUsage({ repo, allMasterCards, onInspectCardInCompare }) {
  const snapshot = repo?.getDataSnapshot?.('communitySupportUsage', bundledSnapshot) || bundledSnapshot;
  const [scenario, setScenario] = useState('all');
  const [sample, setSample] = useState('careers');
  const [days, setDays] = useState('30');
  const isTeamTrials = sample === 'teamTrials';
  const period = snapshot.periods[days] ? days : '30';
  const window = snapshot.periods[period][scenario];
  const bucket = window[sample];
  const rows = buildCommunitySupportRows(allMasterCards, bucket);
  const pagination = useInventoryPagination(rows, scenario + ':' + sample + ':' + period);
  const source = new URL(snapshot.source);
  if (scenario !== 'all') source.searchParams.set('scen', scenario);

  return (
    <Panel accent="theme" className="min-w-0 space-y-3 p-3 sm:p-5">
      <div className="space-y-1">
        <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <BarChart3 className="size-4 editorial-icon" aria-hidden="true" /> Cartas mais usadas
        </h3>
        <p className="text-xs text-ink-secondary">
          Global · Janela de {period} dias · Dados de {date(window.updated)}.{' '}
          <a className="underline editorial-accent" href={source.href} target="_blank" rel="noreferrer">Data: umas.gg</a>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Amostra de uso das cartas" className="flex flex-wrap gap-1.5">
          {[['careers', 'Cenários'], ['teamTrials', 'Team Trials']].map(([key, label]) => (
            <Button key={key} type="button" size="sm" variant="tertiary" className="theme-choice"
              aria-pressed={sample === key} onClick={() => setSample(key)}>{label}</Button>
          ))}
        </div>
        <Select className="w-auto max-w-full text-xs" value={period} aria-label="Período das cartas mais usadas" onChange={(event) => setDays(event.target.value)}>
          {Object.keys(snapshot.periods).map(value => <option key={value} value={value}>{value} dias</option>)}
        </Select>
        <Select className="w-auto max-w-full text-xs" value={scenario} aria-label="Cenário das cartas mais usadas"
          onChange={(event) => setScenario(event.target.value)}>
          {SCENARIOS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </Select>
      </div>
      <div aria-live="polite" className="space-y-1 text-xs text-ink-secondary rounded-control border border-line bg-subsurface p-2.5">
        <p><strong className="text-ink">{NUMBER.format(bucket.decks)} decks completos</strong> no recorte.
          {!isTeamTrials && bucket.from && bucket.to && <> Período: {date(bucket.from)} a {date(bucket.to)}.</>}
        </p>
        <p>{isTeamTrials
          ? 'Decks de treino das Umas escaladas em Team Trials: Top 100 oficial e outros times monitorados. É uma amostra agregada, não um ranking Top 500. O filtro usa o cenário em que a Uma foi treinada.'
          : 'Decks das carreiras de veteranas emprestadas. A amostra tende a destacar as melhores carreiras, não todas as jogadas.'}</p>
        {bucket.decks > 0 && bucket.decks < 50 && <p className="font-semibold theme-warning-copy">Amostra pequena: poucas carreiras podem mudar bastante a ordem.</p>}
        <p>A porcentagem indica a presença da carta nos decks, não taxa de vitória nem nota técnica.</p>
        {rows.length < bucket.cards.length && <p>Cartas ainda não disponíveis no catálogo local ficam fora da lista, mas a amostra não muda.</p>}
      </div>
      {rows.length ? (
        <>
          <InventoryPagination label="cartas mais usadas" pagination={pagination} />
          <ol start={pagination.start + 1} aria-label="Cartas por frequência de uso" className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {pagination.items.map(({ master, rank, count, share }) => (
              <li key={master.id} className="min-w-0">
                <Panel variant="subpanel" className="h-full space-y-2 p-2.5 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SupportCardThumb master={master} size="sm" />
                    <div className="space-y-1 min-w-0">
                      <h4 className="text-sm font-extrabold text-ink break-words">#{rank} {master.name}</h4>
                      {master.title && <p className="text-2xs text-ink-secondary break-words">{master.title}</p>}
                      <div className="flex flex-wrap items-center gap-1.5"><Pennant rarity={master.rarity} size="xs" /><SupportTypeIcon type={master.cardType} size="xs" /></div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold tabular-nums editorial-accent">{SHARE.format(share)} · {NUMBER.format(count)} decks</span>
                    <Button type="button" variant="tertiary" size="xs" aria-label={'Analisar carta: ' + master.name + ', posição ' + rank}
                      onClick={() => onInspectCardInCompare(master.id)}>Analisar carta</Button>
                  </div>
                </Panel>
              </li>
            ))}
          </ol>
          <InventoryPagination label="cartas mais usadas" pagination={pagination} bottom />
        </>
      ) : <p role="status" className="text-xs text-ink-secondary">Sem cartas com dados nesse recorte.</p>}
    </Panel>
  );
}
