import React, { useId, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, Star, X } from 'lucide-react';
import GameSkillIcon from '../visuals/GameSkillIcon';
import { findSkillIconId } from '../../engine/skills/skillIconCatalog';
import { Button, Input } from '../ui';

const LIMIT = 8;
const PAGE_SIZE = 12;
const FILTERS = [['all', 'Todas'], ['compatible','Compatíveis'], ['recommended','Recomendadas'], ['selected','Selecionadas']];

export default function ParentSparkPicker({ catalog, recommended, selected, ownedIds, label, onApply }) {
  const dialogRef=useRef(null), triggerRef=useRef(null), searchRef=useRef(null);
  const heading=useId();
  const [draft,setDraft]=useState(selected);
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('all');
  const [page,setPage]=useState(1);
  const top = useMemo(()=>new Map(recommended.map((skill,index)=>[skill.key,{...skill,rank:index+1}])),[recommended]);
  const matches=useMemo(()=>{
    const term=query.trim().toLowerCase();
    return catalog.filter(skill=>
      (filter==='all' || filter==='compatible' && skill.compatible || filter==='recommended' && top.has(skill.key) || filter==='selected' && draft.includes(skill.key)) &&
      (!term || (skill.name + ' ' + skill.sources.map(s=>s.name).join(' ')).toLowerCase().includes(term)))
      .sort((a,b)=>(top.get(a.key)?.rank || 999)-(top.get(b.key)?.rank || 999) || Number(b.compatible)-Number(a.compatible) || b.fitScore-a.fitScore || a.name.localeCompare(b.name));
  },[catalog,query,filter,top,draft]);
  const pages=Math.max(1,Math.ceil(matches.length/PAGE_SIZE));
  const currentPage=Math.min(page,pages);
  const visible=matches.slice((currentPage-1)*PAGE_SIZE,currentPage*PAGE_SIZE);
  const open=()=>{
    setDraft([...selected]);setQuery('');setFilter('all');setPage(1);
    dialogRef.current?.showModal();
    if(window.matchMedia('(pointer: fine)').matches) searchRef.current?.focus({preventScroll:true});
  };
  const close=()=>dialogRef.current?.close();
  const toggle=key=>setDraft(prev=>prev.includes(key)?prev.filter(id=>id!==key):prev.length<LIMIT?[...prev,key]:prev);
  const apply=()=>{if(draft.length!==selected.length||draft.some((id,i)=>id!==selected[i]))onApply(draft);close();};
  const draftSkills=draft.flatMap(key=>{const skill=catalog.find(item=>item.key===key);return skill?[skill]:[];});
  return <>
    <Button ref={triggerRef} size="xs" variant="tertiary" onClick={open} aria-haspopup="dialog">
      <Plus className="size-4" aria-hidden="true" /> Selecionar White Sparks
    </Button>
    <dialog ref={dialogRef} aria-modal="true" onClick={(event) => { if (event.target === event.currentTarget) close(); }} onClose={()=>triggerRef.current?.focus({preventScroll:true})} aria-labelledby={heading} className="skill-picker-dialog m-auto w-11/12 max-w-4xl max-h-[90dvh] overflow-hidden rounded-card border border-line-strong bg-surface p-0 text-ink shadow-paper backdrop:bg-black/60">
      <div className="flex flex-col max-h-[88dvh]">
        <header className="flex items-start justify-between gap-2 border-b border-line px-3 py-2.5 sm:px-5 sm:py-4">
          <div className="min-w-0"><p className="text-xs font-bold editorial-accent">{label}</p><h4 id={heading} className="font-display text-lg font-extrabold text-ink">Selecionar White Sparks</h4><p className="text-2xs text-ink-secondary">As famílias White/Gold aparecem uma única vez. Marque até {LIMIT}.</p></div>
          <Button size="xs" variant="ghost" onClick={close} aria-label="Fechar seleção"><X className="size-4" aria-hidden="true" /></Button>
        </header>
        <div className="skill-picker-scroll min-h-0 overflow-y-auto grid md:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]">
          <section aria-label="Catálogo de White Sparks" className="min-w-0 p-3 sm:p-4 space-y-2.5">
            <div className="relative"><Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-ink-muted" aria-hidden="true" /><Input ref={searchRef} type="search" aria-label="Buscar White Spark" placeholder="Nome da skill ou Gold..." className="pl-9 min-w-0" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} /></div>
            <div role="group" aria-label="Filtrar White Sparks" className="flex flex-wrap gap-1.5">
              {FILTERS.map(([id,text])=><button key={id} type="button" aria-pressed={filter===id} onClick={()=>{setFilter(id);setPage(1);}} className="theme-choice rounded-control border border-line bg-subsurface px-2.5 py-1.5 text-xs font-bold text-ink-secondary">{text}</button>)}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-2xs text-ink-secondary" aria-live="polite">{matches.length} famílias · {catalog.length} no catálogo</p><Button size="xs" variant="tertiary" disabled={!recommended.length} onClick={()=>setDraft(recommended.slice(0,LIMIT).map(skill=>skill.key))}><Star className="size-3.5" /> Usar recomendadas</Button></div>
            <p className="text-2xs text-ink-secondary">Cartas-fonte e inventário indicam disponibilidade, não popularidade. Top 8 avalia o perfil de herança.</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-1.5">
              {visible.map(skill=>{
                const rank=top.get(skill.key), checked=draft.includes(skill.key);
                const ids=new Set(skill.sources.filter(s=>s.cardId).map(s=>s.cardId));
                const count=[...ids].filter(id=>ownedIds.has(id)).length;
                return <li key={skill.key}>
                  <button type="button" aria-pressed={checked} aria-label={(checked?'Remover ':'Adicionar ')+skill.name} disabled={!checked&&draft.length>=LIMIT} onClick={()=>toggle(skill.key)}
                    className={`w-full text-left rounded-control border px-2.5 py-2 text-xs text-ink disabled:opacity-45 ${checked?'bg-sakura-bg border-sakura':rank?'build-theme-note border-line-strong':'border-line bg-subsurface'}`}>
                    <span className="flex items-center gap-1.5 min-w-0 font-bold"><GameSkillIcon iconId={findSkillIconId(skill.name)} className="size-6 shrink-0" /><span className="flex-1 min-w-0 break-words">{skill.name}</span>{checked?<Check className="size-4 shrink-0 editorial-accent"/>:<Plus className="size-4 shrink-0 text-ink-muted"/>}</span>
                    {rank && <span className="flex items-center gap-1 mt-1 text-2xs font-extrabold editorial-accent"><Star className="size-3 shrink-0" /> Top {rank.rank} · {rank.reason}</span>}
                    <span className="block text-2xs text-ink-secondary">{skill.role} · {ids.size} cartas-fonte · Você tem {count}{!skill.compatible?' · fora do alvo':''}</span>
                  </button>
                </li>;
              })}
            </ul>
            {matches.length===0 && <p className="text-xs text-ink-secondary py-3">Nenhuma família encontrada neste recorte.</p>}
            {pages>1 && <nav aria-label="Páginas do catálogo" className="flex items-center justify-between gap-2"><Button size="xs" variant="tertiary" disabled={currentPage<=1} onClick={()=>setPage(currentPage-1)}>Anterior</Button><span className="text-xs text-ink-secondary">Página {currentPage} de {pages}</span><Button size="xs" variant="tertiary" disabled={currentPage>=pages} onClick={()=>setPage(currentPage+1)}>Próxima</Button></nav>}
          </section>
          <section aria-label="White Sparks escolhidos" className="min-w-0 bg-subsurface border-t md:border-t-0 md:border-l border-line p-3 sm:p-4 space-y-2">
            <div className="flex items-center justify-between gap-2"><h5 className="text-sm font-extrabold">Escolhidas ({draft.length}/{LIMIT})</h5><Button size="xs" variant="ghost" disabled={!draft.length} onClick={()=>setDraft([])}>Remover todas</Button></div>
            {!draft.length ? <p className="text-xs text-ink-secondary">Selecione no catálogo. As mudanças entram no deck ao aplicar.</p> : <ul className="space-y-1.5">{draftSkills.map(skill=><li key={skill.key} className="flex items-center gap-2 bg-surface rounded-control border border-line p-2"><GameSkillIcon iconId={findSkillIconId(skill.name)} className="size-6 shrink-0" /><span className="min-w-0 flex-1 text-xs font-bold break-words">{skill.name}{top.has(skill.key)&&<small className="block editorial-accent">Top {top.get(skill.key).rank}</small>}</span><Button size="xs" variant="ghost" aria-label={'Remover da seleção '+skill.name} onClick={()=>toggle(skill.key)}><X className="size-4" /></Button></li>)}</ul>}
          </section>
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-3 py-2.5 sm:px-5 sm:py-3">
          <span className="mr-auto text-xs text-ink-secondary">{draft.length}/{LIMIT} selecionados</span>
          <Button size="xs" variant="tertiary" onClick={close}>Cancelar</Button>
          <Button size="xs" variant="primary" onClick={apply}>Aplicar White Sparks</Button>
        </footer>
      </div>
    </dialog>
  </>;
}
