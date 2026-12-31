import React, { useMemo, useState } from 'react';
import { Panel, Button, StatChip } from './ui';
import AnimatedSelect from './ui/AnimatedSelect';
import { ChevronDown } from 'lucide-react';
import CmSkillCard from './CmSkillCard';
import CmEssentialPlan, { CmAptitudeRanks } from './CmEssentialPlan';
import { createCmRacePreset } from '../engine/cmRacePreset';
import { UmaAvatar, SupportCardThumb } from './GameVisuals';
import { getSupportCardLevel } from './gameVisualHelpers';
import { calculateDynamicCmBuild, cmCourseFacts, rankDynamicCmUmas } from '../engine/dynamicCmGuide';
import { synergyToneClass, describeCardSynergy } from '../engine/synergyPresentation';

function RankedUmas({label,list,selected,onSelect}) {
  const rows = entries => entries.map(({uma,grades,reason,owned})=><li key={uma.id}>
      <button type="button" onClick={()=>onSelect(uma.id)} aria-pressed={selected===uma.id}
        className="theme-choice w-full rounded-control border border-line bg-subsurface p-2 text-left">
        <span className="flex gap-2 items-start"><span className="shrink-0"><UmaAvatar master={uma} size="sm"/></span>
          <span className="min-w-0">
            <span className="block text-sm font-extrabold text-ink">{uma.name} <span className="text-xs font-normal text-ink-secondary">· {uma.title}</span></span>
            <span className="block text-xs text-ink-muted">Piso {grades[0]} · Distância {grades[1]} · Estilo {grades[2]}{owned?' · No inventário':''}</span>
            <span className="block text-xs text-ink-secondary mt-1">{reason}</span>
          </span>
        </span>
      </button>
    </li>);
  return <section className="min-w-0 space-y-2">
    <h5 className="font-extrabold text-ink">{label}</h5>
    {!list.length && <p className="text-sm text-ink-secondary">Nenhuma Uma compatível encontrada neste grupo.</p>}
    <ul className="space-y-1.5">{rows(list.slice(0,4))}</ul>
    {list.length>4 && <details><summary className="cursor-pointer text-xs font-bold editorial-accent">Ver mais opções ({list.length-4})</summary><ul className="mt-2 space-y-1.5">{rows(list.slice(4))}</ul></details>}
  </section>;
}

function CompatibleSkillList({skills,additional=false}) {
  return <ul className="grid gap-2 sm:grid-cols-2" data-testid={additional?'cm-extra-skill-list':'cm-main-skill-list'}>
    {skills.map(s=><CmSkillCard key={s.skillName} name={s.skillName} isGold={s.isGold}
      sourceType={s.sourceType} role={s.role} conditionalEvolution={s.conditionalEvolution}
      statusText={s.unlocked===false?'Awakening necessário':undefined}
      sourceText={s.sources.join(' / ')}
      note={s.delay===0?'Janela possível no início de late-race':undefined}/>)}
  </ul>;
}
export default function DynamicChampionsGuide({repo,edition,style,ownedUmas,ownedCards,ownedParents,allMasterUmas,onUseUma,restore}) {
  const [selection,setSelection]=useState(restore?.umaId||null);
  const [mode,setMode]=useState(restore?.mode || (ownedCards.length?'inventory':'reference'));
  const [scenarioId,setScenarioId]=useState(repo.getScenario(restore?.scenarioId)?restore.scenarioId:'scenario_grandmasters');
  const rankings=useMemo(()=>rankDynamicCmUmas({edition,style,umas:allMasterUmas,ownedUmas}),[edition,style,allMasterUmas,ownedUmas]);
  const selected=rankings.all.find(p=>p.uma.id===selection)?.uma || rankings.inventory[0]?.uma || rankings.global[0]?.uma;
  const facts=useMemo(()=>cmCourseFacts(edition,style),[edition,style]);
  const build=useMemo(()=>selected && repo.getScenario(scenarioId)
    ? calculateDynamicCmBuild({repo,edition,style,scenarioId,uma:selected,ownedUmas,ownedCards,ownedParents,reference:mode==='reference'}) : null,
    [repo,edition,style,scenarioId,selected,ownedUmas,ownedCards,ownedParents,mode]);
  return <Panel as="section" variant="subpanel" className="p-3 sm:p-4 space-y-4 min-w-0" aria-label="Recomendações dinâmicas de Champions Meeting">
    <div className="space-y-1">
      <h4 className="text-base font-extrabold text-ink">Recomendações para {edition.name}</h4>
      <p className="text-xs font-bold editorial-accent">{edition.region==='jp'?'Prévia calculada · condições projetadas do JP':'Análise calculada · não é ranking observado de jogadores'}</p>
      <p className="text-sm text-ink-secondary">Compara o catálogo Global disponível, aptidão, crescimento, kit e condições conhecidas. Não estima taxa de vitória nem inclui Umas futuras que ainda não constam do catálogo.</p>
      {edition.number===24 && <a href={edition.mapUrl} target="_blank" rel="noreferrer" className="text-xs font-bold editorial-accent hover:underline">Guia comunitário de Aries (Mihono Studios, análise pré-evento)</a>}
    </div>
    {!!facts.segment && <p className="rounded-control border border-line bg-surface p-2 text-sm text-ink-secondary">
      Late-race começa aproximadamente aos <strong className="text-ink">{facts.lateStart} m · {facts.segment}</strong>.
      {facts.model?.finalStraight && <> Reta final a partir de {facts.model.finalStraight.from} m.</>} Priorize aceleração na transição; a posição e o gatilho ainda precisam ser testados.</p>}
    <CmAptitudeRanks edition={edition} style={style} uma={selected}/>
    <div className="grid gap-3 lg:grid-cols-2">
      <RankedUmas label="Opções calculadas do Global" list={rankings.global} selected={selected?.id} onSelect={setSelection}/>
      <RankedUmas label="Opções do seu inventário" list={rankings.inventory} selected={selected?.id} onSelect={setSelection}/>
    </div>
    {!selected && <><p className="text-sm text-ink-secondary">Nenhuma opção com aptidões B ou melhores para a combinação. Runaway exige uma variante que possa desbloquear a skill.</p><CmEssentialPlan repo={repo} edition={edition} style={style} ownedUmas={ownedUmas} ownedCards={ownedCards} ownedParents={ownedParents}/></>}
    {selected && build && <>
      <section className="min-w-0 space-y-2 border-t border-line pt-3" aria-label="Build calculada">
        <h5 className="font-extrabold text-ink">Build de {selected.name}</h5>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="space-y-1 min-w-0"><span className="text-xs font-bold text-ink-secondary">Uma treinando</span>
            <AnimatedSelect aria-label="Uma treinando" className="w-full" value={selected.id} onChange={e=>setSelection(e.target.value)}>{rankings.all.map(({uma})=><option key={uma.id} value={uma.id}>{uma.name} · {uma.title}</option>)}</AnimatedSelect>
          </label>
          <label className="space-y-1 min-w-0"><span className="text-xs font-bold text-ink-secondary">Cenário de treino</span>
            <AnimatedSelect aria-label="Cenário de treino" className="w-full" value={scenarioId} onChange={e=>setScenarioId(e.target.value)}>{repo.getAllScenarios().map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</AnimatedSelect>
          </label>
        </div>
        <div role="group" aria-label="Base da build calculada" className="flex flex-wrap gap-2">
          <Button size="xs" variant="tertiary" className="theme-choice" aria-pressed={mode==='inventory'} onClick={()=>setMode('inventory')}>Meu inventário</Button>
          <Button size="xs" variant="tertiary" className="theme-choice" aria-pressed={mode==='reference'} onClick={()=>setMode('reference')}>Referência MLB</Button>
          {onUseUma && <Button size="xs" variant="tertiary" onClick={()=>onUseUma(selected.id,style,'race',createCmRacePreset({repo,edition,uma:selected,style,build,ownedUmas,ownedCards,ownedParents}))}>Testar esta Uma</Button>}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-1.5">
          {Object.entries(build.context.target).map(([stat,target])=><div key={stat} className="rounded-control bg-surface border border-line p-2 min-w-0">
            <StatChip stat={stat} label={stat==='Wisdom'?'Wit':stat} className="max-w-full [&>img]:size-5"/>
            <p className="text-sm font-extrabold text-ink mt-1">{target}</p>
          </div>)}
        </div>
        <p className="text-xs text-ink-secondary">Metas iniciais estimadas, não requisitos. {edition.distance==='Long'?'Reserve Recovery e teste Stamina com a composição real, especialmente sob debuffs e disputa de ponta.':'Ajuste no teste de corrida conforme a ativação e a posição.'}</p>
        <p className="text-sm text-ink-secondary"><strong className={synergyToneClass(build.fit.tone)}>Sinergia {build.fit.label.toLowerCase()}</strong> · {build.fit.reason}{build.ratio?' · '+build.ratio:''}</p>
        {build.cards.length<6 && <p className="text-sm text-gold-text">Deck incompleto ({build.cards.length}/6). {mode==='inventory' ? 'Adicione cartas ao inventário ou consulte a referência MLB; não há empréstimos extras.' : 'Não foram encontrados seis slots legais para este modelo de deck.'}</p>}
        {mode==='reference' && <p className="text-xs text-ink-muted">Referência técnica com cartas em MLB; não pressupõe que você tenha todas.</p>}
        <ol data-testid="dynamic-cm-deck" className="grid sm:grid-cols-2 gap-2">
          {build.cards.map(c=>{
            const owned=ownedCards.find(x=>x.cardId===c.cardId);
            const fit=describeCardSynergy(c,{...build.context,repo,uma:selected,deckCards:build.cards});
            const level=getSupportCardLevel(c.master.rarity,c.uncapLevel,c.isRental||mode==='reference'?undefined:owned?.cardLevel);
            return <li key={c.cardId} className="rounded-control border border-line bg-surface p-2 min-w-0 space-y-1">
              <div className="flex gap-2 items-start"><span className="shrink-0"><SupportCardThumb master={c.master} size="xs" uncapLevel={c.uncapLevel} cardLevel={level}/></span>
                <div className="min-w-0"><p className="text-sm font-extrabold text-ink break-words">{c.master.name}</p>
                  <p className="text-xs text-ink-secondary">{c.master.title} · {c.master.cardType==='Wisdom'?'Wit':c.master.cardType}</p>
                  <p className="text-xs text-ink-muted">{mode==='reference'?'MLB · '+(owned?'No inventário':'Falta no inventário'):c.isRental?'Empréstimo MLB':'Própria · Nv. '+level}</p>
                </div>
              </div><p className={'text-xs font-bold '+synergyToneClass(fit.tone)}>Sinergia {fit.label.toLowerCase()}</p><p className="text-xs text-ink-secondary">{fit.reason}</p>
            </li>;
          })}
        </ol>
      </section>
      <CmEssentialPlan repo={repo} edition={edition} style={style} uma={selected} ownedUmas={ownedUmas} ownedCards={ownedCards} ownedParents={ownedParents} deckCards={build.cards}/>
      <section className="border-t border-line pt-3 space-y-2" aria-label="Skills calculadas">
        <h5 className="font-extrabold text-ink">Skills compatíveis com a build</h5>
        <p className="text-xs text-ink-secondary">Fontes da Uma e das cartas selecionadas. Restrições conhecidas de distância, estratégia e pista são verificadas; condições de posição/RNG continuam condicionais.</p>
        {!build.skills.length && <p className="text-sm text-ink-muted">Sem skills classificadas no catálogo para esta seleção.</p>}
        <CompatibleSkillList skills={build.skills.slice(0,8)}/>
        {build.skills.length>8 && <details className="group rounded-control border border-line bg-subsurface overflow-hidden" data-testid="cm-extra-skills-drawer">
          <summary className="flex items-center gap-2 cursor-pointer list-none p-3 rounded-control text-sm font-extrabold text-ink">
            <ChevronDown className="editorial-icon size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true"/>
            <span className="flex-1">Mais skills</span><span className="rounded-chip border border-line bg-surface px-2 py-0.5 text-xs text-ink-secondary">{build.skills.length-8} opções</span>
          </summary>
          <div className="border-t border-line p-2.5"><CompatibleSkillList skills={build.skills.slice(8)} additional/></div>
        </details>}
      </section>
      <section className="border-t border-line pt-3 space-y-2" aria-label="Parents e Sparks calculados">
        <h5 className="font-extrabold text-ink">Parents e Sparks</h5>
        <p className="text-xs text-ink-secondary">Heranças em ordem de prioridade para esta pista e Uma. A Unique herdada tem efeito menor que a própria; a ativação depende da posição. Só um Parent pode ser emprestado. Não são dados de uso observado.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {build.parents.slice(0,4).map((p,index)=><div key={p.uma.id} data-testid={index===0?'cm-priority-inheritance':undefined} className={'rounded-control border p-2 flex gap-2 '+(index===0?'border-[var(--theme-accent)] bg-surface':'border-line bg-subsurface')}>
            <span className="shrink-0"><UmaAvatar master={p.uma} size="sm"/></span>
            <div className="min-w-0 space-y-0.5">
              <p className={'text-xs font-bold '+(index===0?'editorial-accent':'text-ink-muted')}>{index===0?(p.priority==='high'?'Herança prioritária':'Melhor alternativa condicional'):'Alternativa'} · {p.role}</p>
              <p className="text-sm font-extrabold text-ink">{p.skill}</p>
              <p className="text-xs text-ink-secondary">{p.uma.name} · {p.uma.title}</p>
              <p className="text-xs text-ink-muted">{p.saved?'Parent próprio salvo':p.savedFriend?'Empréstimo salvo':p.own?'Uma no inventário · preparar Parent':'Referência para empréstimo'}</p>
              <p className="text-xs text-ink-secondary">{p.note}</p>
            </div>
          </div>)}
        </div>
        {!build.parents.length && <p className="text-sm text-ink-secondary">Sem Unique herdada classificada com este perfil.</p>}
        {!!build.savedParents.length && <details className="rounded-control border border-line bg-surface p-2">
          <summary className="text-sm font-bold editorial-accent cursor-pointer">Parents cadastrados compatíveis ({build.savedParents.length})</summary>
          <ul className="mt-2 space-y-2">{build.savedParents.map(p=><li key={p.id} className="flex gap-2 items-start">
            <UmaAvatar master={p.uma} size="sm"/><div className="min-w-0 text-xs text-ink-secondary">
              <p className="font-bold text-ink">{p.uma.name} · {p.uma.title}</p>
              <p>{p.source==='friend'?'Empréstimo salvo':'Parent próprio'} · Unique {p.uniqueStars}★{p.uniqueFit?' compatível':''}</p>
              <p>{p.blue} · {p.pink} · {p.whites} White Sparks compatíveis</p>
            </div>
          </li>)}</ul>
        </details>}
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-control border border-line bg-surface p-2"><p className="text-xs font-bold text-sky">Blue Sparks</p><p className="text-sm text-ink">{build.blue.starsLayout}</p></div>
          <div className="rounded-control border border-line bg-surface p-2"><p className="text-xs font-bold text-sakura">Pink Sparks</p><p className="text-sm text-ink">{build.pink.priorityTarget}</p></div>
        </div>
        <details><summary className="text-sm font-bold editorial-accent cursor-pointer">White Sparks sugeridos</summary><ul className="mt-2 space-y-1 text-sm text-ink-secondary">{build.white.skills.map(s=><li key={s.name}>{s.name} · {s.inDeckOrUma?'Já na build':'Buscar nos Parents'}</li>)}</ul></details>
      </section>
    </>}
  </Panel>;
}
