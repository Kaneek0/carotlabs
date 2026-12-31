import React, { useMemo, useState } from 'react';
import { Panel } from './ui';
import { cmAptitudeTargets, personalizedCmEssentialGroups } from '../engine/cmEssentialSkills';
import CmSkillCard from './CmSkillCard';

export function CmAptitudeRanks({ edition,style,uma }) {
  const ranks=cmAptitudeTargets(edition,style,uma);
  return <Panel as="section" variant="subpanel" className="p-3 space-y-2 min-w-0" aria-label="Ranks de aptidão recomendados">
    <div className="space-y-1">
      <h4 className="font-extrabold text-ink">Ranks principais de aptidão</h4>
      <p className="text-xs text-ink-secondary">{uma?'Aptidões base de '+uma.name+' · '+uma.title+'.':'Metas para a edição e o estilo selecionado.'} Busque distância S e corrija as aptidões abaixo de A via Pink Sparks.</p>
    </div>
    <dl className="grid gap-2 sm:grid-cols-3">
      {ranks.map(r=><div key={r.axis} className="rounded-control border border-line bg-surface p-2.5 min-w-0">
        <dt className="text-xs font-bold text-ink-muted">{r.axis} · {r.label}</dt>
        <dd className="flex flex-wrap gap-2 items-center mt-1">
          {r.rank && <span className={'text-xs font-bold '+(r.correction?'text-gold-text':'text-ink-secondary')}>Atual {r.rank}</span>}
          <span className="text-lg font-extrabold text-ink" data-testid={'cm-aptitude-'+r.axis}>Alvo {r.target}</span>
          {r.rank && <span className={'rounded-chip px-1.5 py-0.5 border text-xs font-bold '+(r.correction?'border-gold-text/40 text-gold-text':r.met?'border-line text-turf':'border-line text-ink-secondary')}>{r.correction?'Corrigir com Sparks':r.met?'Já no alvo':'Buscar S'}</span>}
        </dd>
        <p className="text-xs text-ink-secondary mt-1">{r.note}</p>
      </div>)}
    </dl>
  </Panel>;
}

function EssentialOption({meta,source,otherSources=false}) {
  return <CmSkillCard name={meta.name} id={meta.id} source={source} compact flat additionalSources={otherSources}/>;
}

export default function CmEssentialPlan({repo,edition,style,uma,ownedUmas,ownedCards,ownedParents,deckCards}) {
  const [selectedView,setSelectedView]=useState('essential');
  const groups=useMemo(()=>repo?personalizedCmEssentialGroups(edition,style,{repo,uma,ownedUmas,ownedCards,ownedParents,deckCards}):[],
    [repo,edition,style,uma,ownedUmas,ownedCards,ownedParents,deckCards]);
  const essential=groups.filter(g=>g.priority==='essential');
  const conditional=groups.filter(g=>g.priority==='conditional'&&g.options.length);
  const adjustments=groups.filter(g=>g.changes.length);
  const sources=[...new Map(groups.flatMap(g=>[...g.options,...g.changes]).filter(o=>o.source?.sources?.length>1).map(o=>[o.meta.id,o])).values()];
  const availableCount=essential.reduce((total,g)=>total+g.options.length,0);
  const adjustmentCount=adjustments.reduce((total,g)=>total+g.changes.length,0);
  const conditionalCount=conditional.reduce((total,g)=>total+g.options.length,0);
  const views=[
    {id:'essential',label:'Essenciais',count:availableCount},
    {id:'conditional',label:'Complementares',count:conditionalCount},
    {id:'adjustments',label:'Ajustes de deck',count:adjustmentCount},
    {id:'sources',label:'Outras fontes',count:sources.length},
  ];
  const renderGroup=(g,index,changes=false)=>{
    const options=changes?g.changes:g.options;
    return <article key={g.id} className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)] lg:gap-5 py-3 min-w-0" data-testid={changes?'cm-adjustment-'+g.id:'cm-essential-'+g.id}>
      <div className="flex items-start gap-2 min-w-0">
        <span aria-hidden="true" className="shrink-0 rounded-control border border-line bg-subsurface size-7 flex items-center justify-center text-xs font-extrabold editorial-accent tabular-nums">{String(index+1).padStart(2,'0')}</span>
        <div className="min-w-0">
          <h5 className="text-sm leading-snug font-extrabold text-ink">{g.label}</h5>
          <p className="text-xs leading-relaxed text-ink-secondary mt-1">{g.note}</p>
          {!changes&&g.changes.length>0&&<button type="button" onClick={()=>setSelectedView('adjustments')} className="text-xs font-bold editorial-accent hover:underline mt-1 text-left">{g.changes.length} {g.changes.length===1?'ajuste possível':'ajustes possíveis'} →</button>}
        </div>
      </div>
      {options.length ? <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2 content-start" data-testid={changes?'cm-skill-deck-changes':'cm-available-skills'}>{options.map(({meta,source})=><EssentialOption key={meta.id} meta={meta} source={source}/>)}</ul> :
        <p className="self-start rounded-control border border-line bg-subsurface p-2 text-xs text-gold-text">Nenhuma fonte confirmada na build atual para esta rota.</p>}
    </article>;
  };

  return <Panel as="section" variant="subpanel" className="p-3 sm:p-4 space-y-3 min-w-0" aria-label="Skills essenciais do CM">
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2 items-baseline justify-between">
        <h4 className="font-extrabold text-ink">Skills essenciais · prioridade máxima</h4>
        <span className="text-xs font-bold editorial-accent">{availableCount} opções na rota de treino</span>
      </div>
      <p className="text-xs text-ink-secondary">Prioridades da Uma e do deck selecionados. Uma versão por família; fonte disponível não garante ativação.</p>
      {edition.number===24 && <a href={edition.mapUrl} target="_blank" rel="noreferrer" className="text-xs font-bold editorial-accent hover:underline">Referência de preparação pré-CM: Mihono Studios</a>}
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-control border border-line bg-surface" role="group" aria-label="Visualização do plano de skills">
      {views.map(view=><button key={view.id} type="button" aria-pressed={selectedView===view.id} data-testid={'cm-skill-view-'+view.id} onClick={()=>setSelectedView(view.id)}
        className={'min-w-0 flex items-center justify-between gap-1.5 rounded-control px-2.5 py-2 transition-colors text-xs font-extrabold text-left border '+(selectedView===view.id?'border-line editorial-accent':'border-transparent text-ink-secondary hover:bg-subsurface')}>
        <span>{view.label}</span><span className="shrink-0 tabular-nums text-xs font-bold">{view.count}</span>
      </button>)}
    </div>
    {selectedView==='essential'&&<div className="divide-y divide-line" data-testid="cm-essential-grid">{essential.map((g,index)=>renderGroup(g,index))}</div>}
    {selectedView==='conditional'&&<section aria-label="Skills complementares" className="space-y-1">
      <p className="text-xs text-ink-secondary">Opções situacionais para complementar as prioridades, de acordo com as condições da corrida.</p>
      {conditional.length?<div className="divide-y divide-line">{conditional.map((g,index)=>renderGroup(g,index))}</div>:<p className="text-sm text-ink-muted py-3">Nenhuma opção complementar confirmada.</p>}
    </section>}
    {selectedView==='adjustments'&&<section aria-label="Ajustes de deck" className="space-y-1">
      <p className="text-xs text-ink-secondary">Estas skills não estão na build atual. Considere trocar uma carta própria ou o único slot de empréstimo.</p>
      {adjustments.length?<div className="divide-y divide-line">{adjustments.map((g,index)=>renderGroup(g,index,true))}</div>:<p className="text-sm text-ink-muted py-3">Nenhum ajuste de deck necessário para as opções avaliadas.</p>}
    </section>}
    {selectedView==='sources'&&<section className="space-y-2" aria-label="Outras fontes de skills">
      <h5 className="font-extrabold text-ink text-sm">Outras fontes verificadas</h5>
      <p className="text-xs text-ink-secondary">Fontes adicionais confirmadas no catálogo para estas skills. Confira se a carta ou Parent faz parte da sua build.</p>
      {sources.length?<ul className="grid gap-x-5 gap-y-1 sm:grid-cols-2" data-testid="cm-verified-source-list">
        {sources.map(({meta,source})=><EssentialOption key={meta.id} meta={meta} source={source} otherSources/>)}
      </ul>:<p className="text-sm text-ink-muted py-3">Nenhuma fonte adicional confirmada para esta seleção.</p>}
    </section>}
  </Panel>;
}
