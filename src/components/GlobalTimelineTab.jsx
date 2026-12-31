import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Trophy, Sparkles, Clock, ExternalLink, ChevronLeft, ChevronRight, Search, Flag, Gift } from 'lucide-react';
import { Button, Panel, Select } from './ui';
import bundledTimeline from '../data/global_timeline.json';
import { resolveGlobalTimeline, timelineDate, timelineMonth, timelinePhase, describeFreeScouts } from '../engine/globalTimeline';

const categories = {
  all:'Todas', banner:'Banners', champions_meeting:'Champions Meeting', event:'Eventos', campaign:'Campanhas', other:'Outros',
};
const phaseLabels={current:'Em andamento',upcoming:'Próximos',history:'Histórico'};
const phaseTabs={current:'Agora',upcoming:'Próximos',history:'Histórico'};
const categoryIcon={banner:Sparkles,champions_meeting:Trophy,event:Flag,campaign:Gift,other:CalendarDays};
const categoryLabel={banner:'Banner',champions_meeting:'Champions Meeting',event:'Evento',campaign:'Campanha',other:'Outros'};
const pageSize=12;
const normalized=s=>String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

// Fallback art is only shown for an exact named variant, not a guessed outfit.
function findIllustration(event, repo) {
  if (event.imageUrl) return { url:event.imageUrl, kind:event.imageKind==='official' && event.status==='confirmed' ? 'official' : 'illustrative' };
  if (event.category!=='banner' || !repo) return null;
  const name=normalized(event.name);
  const items=[...(repo.getAllUmas?.()||[]),...(repo.getAllSupportCards?.()||[])];
  const matching=items.find(item=>{
    const title=normalized(item.title).trim();
    const actor=normalized(item.name).replace(/\s*\((ssr|sr|r)\)$/,'').trim();
    return title.length>=4 && name.includes('['+title+']') && actor.length>=3 && name.includes(actor) && (item.thumb||item.image);
  });
  return matching ? {url:matching.thumb||matching.image,kind:'illustrative'} : null;
}

function EventArtwork({art,event}) {
  const [failed,setFailed]=useState(false);
  if (!art || failed) return null;
  const label=art.kind==='official' ? 'Arte oficial' : 'Arte ilustrativa';
  return <figure data-testid="timeline-artwork" className="shrink-0 w-28 sm:w-44 lg:w-52 space-y-1">
    <a href={art.url} target="_blank" rel="noreferrer" aria-label={'Ver arte ampliada: '+event.name} className="rounded-control border border-line bg-surface overflow-hidden min-h-[56px] max-h-28 flex items-center justify-center">
      <img src={art.url} alt={label+' · '+event.name} loading="lazy" decoding="async" referrerPolicy="no-referrer"
        onError={()=>setFailed(true)} className="w-full h-auto max-h-28 object-contain"/>
    </a>
  </figure>;
}

function TimelineRow({event,now,onOpenChampions,repo}) {
  const Icon=categoryIcon[event.category]||CalendarDays;
  const isEstimated=event.status==='estimated';
  const start=event.start||event.estimatedStart;
  const end=event.end||event.estimatedEnd;
  const phase=timelinePhase(event,now);
  const art=findIllustration(event,repo);
  const free=describeFreeScouts(event,now);
  return <article data-testid="timeline-entry" data-category={event.category} data-status={event.status}
    className="grid grid-cols-1 sm:grid-cols-[9rem_minmax(0,1fr)] gap-2 sm:gap-3 items-start">
    <div className="flex sm:flex-col flex-wrap sm:items-end gap-x-2 gap-y-0.5 px-1 pt-1.5 text-xs text-ink-secondary">
      <span className="font-extrabold text-ink">{isEstimated ? '≈ ' : ''}{timelineDate(start,false)}</span>
      <span className="text-2xs">{isEstimated ? 'Previsão de início' : event.leagueSelection ? 'Seleção de liga' : 'Início confirmado'}</span>
    </div>
    <Panel variant="subpanel" className="relative p-3 sm:p-3.5 flex items-start gap-3 border-l-[3px]">
      {art && <EventArtwork key={art.url} art={art} event={event}/>}
      <div className="min-w-0 flex-1 space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="flex items-center gap-1 text-2xs font-bold text-ink-secondary"><Icon className="w-3.5 h-3.5 editorial-icon" />{categoryLabel[event.category]}</span>
        <span className={'px-2 py-0.5 rounded-chip border text-2xs font-extrabold ' + (isEstimated?'build-theme-note build-tone-gold text-gold-text':'editorial-badge')}>{isEstimated?'Estimativa':'Confirmado'}</span>
        {phase==='current' && !isEstimated && <span className="text-2xs font-bold text-turf">Em andamento</span>}
      </div>
      <h3 className="font-extrabold text-sm text-ink break-words">{event.name}</h3>
      {free && <div data-testid="free-scout-info" className={'text-2xs font-bold '+(free.tone==='positive'?'text-turf':free.tone==='warning'?'text-gold-text':'text-ink-muted')}>
        {free.sourceUrl ? <a href={free.sourceUrl} target="_blank" rel="noreferrer" title={free.title} className="hover:underline inline-flex items-center gap-1"><Gift className="w-3.5 h-3.5 shrink-0" aria-hidden="true"/>{free.label}<ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true"/></a> : <span className="inline-flex items-center gap-1"><Gift className="w-3.5 h-3.5 shrink-0" aria-hidden="true"/>{free.label}</span>}
      </div>}
      {event.summary && !/^Projeção do calendário comunitário; pode mudar\.?$/i.test(event.summary) && <p className="text-xs text-ink-secondary break-words">{event.summary}</p>}
      <div className="text-xs text-ink-secondary space-y-0.5">
        <p><strong className="text-ink">{isEstimated?'Início previsto:':event.leagueSelection?'Seleção de liga:':'Início:'}</strong> {timelineDate(start,!isEstimated)}
          {event.estimatedStartLatest && event.estimatedStartLatest!==start ? ' a ' + timelineDate(event.estimatedStartLatest,false) : ''}
        </p>
        {event.roundOne && event.leagueSelection && <p><strong className="text-ink">Round 1:</strong> {timelineDate(event.roundOne)}</p>}
        {event.estimatedLeagueSelection && <p><strong className="text-ink">Seleção estimada:</strong> {timelineDate(event.estimatedLeagueSelection,false)}</p>}
        {end && <p><strong className="text-ink">{event.end?'Fim:':'Fim estimado:'}</strong> {timelineDate(end,Boolean(event.end))}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a href={event.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex gap-1 items-center text-2xs font-bold editorial-accent hover:underline max-w-full break-words">
          {event.sourceLabel}<ExternalLink className="w-3 h-3" aria-hidden="true"/>
        </a>
        {event.category==='champions_meeting' && event.cmNumber && <Button size="xs" variant="tertiary" onClick={()=>onOpenChampions?.(event.cmNumber)}>Ver edição</Button>}
      </div>
      </div>
    </Panel>
  </article>;
}

export default function GlobalTimelineTab({repo,onOpenChampions}) {
  const data = repo?.getDataSnapshot?.('globalTimeline',bundledTimeline) || bundledTimeline;
  const cmData=repo?.getDataSnapshot?.('championsCalendar') || null;
  const [now,setNow]=useState(()=>Date.now());
  const [phase,setPhase]=useState('upcoming');
  const [category,setCategory]=useState('all');
  const [status,setStatus]=useState('all');
  const [query,setQuery]=useState('');
  const [page,setPage]=useState(1);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),60000);return ()=>clearInterval(timer);},[]);
  const entries=useMemo(()=>resolveGlobalTimeline(data,cmData),[data,cmData]);
  const phaseCounts=useMemo(()=>Object.fromEntries(Object.keys(phaseLabels).map(p=>[p,entries.filter(e=>timelinePhase(e,now)===p).length])),[entries,now]);
  const filtered=entries.filter(event=>timelinePhase(event,now)===phase &&
    (category==='all'||event.category===category) && (status==='all'||event.status===status) &&
    (!query || normalized([event.name,event.summary,categoryLabel[event.category]].join(' ')).includes(normalized(query))));
  if(phase==='history') filtered.reverse();
  const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
  const activePage=Math.min(page,totalPages);
  const shown=filtered.slice((activePage-1)*pageSize,activePage*pageSize);
  const select=(setter,value)=>{setter(value);setPage(1);};
  return <div className="space-y-4" data-testid="global-timeline">
    <Panel className="p-3 sm:p-5 space-y-3">
      <div className="flex flex-wrap gap-2 items-start justify-between">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-display font-extrabold text-ink flex items-center gap-2"><CalendarDays className="w-5 h-5 editorial-icon" aria-hidden="true"/> Calendário Global</h2>
          <p className="text-sm text-ink-secondary mt-1">Scouts de corredoras e suportes, Champions Meeting, campanhas e eventos, em ordem de data.</p>
        </div>
        <span className="flex items-center gap-1 text-2xs font-bold text-ink-muted"><Clock className="w-3.5 h-3.5"/> Horário de Brasília</span>
      </div>
      <p className="text-xs text-ink-secondary rounded-control border border-line bg-subsurface p-2.5">Datas confirmadas vêm de anúncios ou dados publicados do Global. Estimativas de calendário da comunidade podem mudar; não são anúncios oficiais.</p>
      {data?.updatedAt && <div className="text-2xs text-ink-muted">Dados consultados na fonte: {timelineDate(data.updatedAt)} · verificação automática ao abrir o site.</div>}
      <div role="group" aria-label="Período do calendário" className="grid grid-cols-3 gap-1 rounded-control border border-line bg-subsurface p-1">
        {Object.entries(phaseTabs).map(([key,label])=><button key={key} type="button"
          className="theme-choice rounded-pill min-h-[40px] min-w-0 border border-line px-1 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-xs font-bold"
          aria-pressed={phase===key} onClick={()=>select(setPhase,key)}>
          <span>{label}</span><span className="text-2xs opacity-75 tabular-nums">{phaseCounts[key]||0}</span>
        </button>)}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-[minmax(0,11rem)_minmax(0,10rem)_minmax(0,1fr)] gap-2 items-end" aria-label="Filtros do calendário">
        <label className="min-w-0 text-xs font-bold text-ink-secondary space-y-1">
          <span className="block">Tipo de evento</span>
          <Select aria-label="Tipo de evento" className="w-full" value={category} onChange={e=>select(setCategory,e.target.value)}>
            {Object.entries(categories).map(([key,label])=><option value={key} key={key}>{key==='all'?'Todos os tipos':label}</option>)}
          </Select>
        </label>
        <label className="min-w-0 text-xs font-bold text-ink-secondary space-y-1">
          <span className="block">Confirmação</span>
          <Select aria-label="Confirmação" className="w-full" value={status} onChange={e=>select(setStatus,e.target.value)}>
            {[['all','Todas'],['confirmed','Confirmados'],['estimated','Estimativas']].map(([key,label])=><option value={key} key={key}>{label}</option>)}
          </Select>
        </label>
        <div className="col-span-2 lg:col-span-1 min-w-0 flex flex-wrap items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 border border-line rounded-control bg-surface px-2 min-h-[40px]">
            <Search className="w-4 h-4 text-ink-muted shrink-0"/>
            <input aria-label="Buscar no calendário" placeholder="Buscar Uma, banner ou evento…" className="min-w-0 w-full outline-none bg-transparent text-xs text-ink" value={query} onChange={e=>select(setQuery,e.target.value)}/>
          </label>
          {(category!=='all'||status!=='all'||query) && <button type="button" className="text-xs font-semibold editorial-accent hover:underline shrink-0"
            onClick={()=>{setCategory('all');setStatus('all');setQuery('');setPage(1);}}>Limpar filtros</button>}
        </div>
      </div>
    </Panel>
    <Panel className="p-3 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="font-extrabold text-ink">{phaseLabels[phase]}</div>
        <span className="text-xs text-ink-muted">{filtered.length} registros</span>
      </div>
      {shown.length===0?<div data-testid="empty-timeline" className="p-5 text-center text-xs text-ink-secondary">Nenhum evento neste filtro.</div>:
        shown.map((event,index)=><React.Fragment key={event.id}>
          {(index===0||timelineMonth(shown[index-1])!==timelineMonth(event)) && <h3 className="border-b border-line pb-1.5 capitalize font-bold text-sm text-ink">{timelineMonth(event)}</h3>}
          <TimelineRow event={event} now={now} repo={repo} onOpenChampions={onOpenChampions}/>
        </React.Fragment>)}
      {totalPages>1&&<div className="flex justify-center items-center gap-2 pt-2 border-t border-line" aria-label="Paginação do calendário">
        <Button size="sm" variant="tertiary" aria-label="Página anterior" disabled={activePage===1} onClick={()=>setPage(activePage-1)}><ChevronLeft className="w-4 h-4"/></Button>
        <span className="text-xs text-ink-secondary">Página {activePage} de {totalPages}</span>
        <Button size="sm" variant="tertiary" aria-label="Próxima página" disabled={activePage===totalPages} onClick={()=>setPage(activePage+1)}><ChevronRight className="w-4 h-4"/></Button>
      </div>}
      <div className="text-2xs text-ink-muted">Projeções de Champions Meeting sem data Global ficam na página de edições.</div>
    </Panel>
  </div>;
}
