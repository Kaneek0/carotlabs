import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, Crosshair, ExternalLink, Trophy } from 'lucide-react';
import { Button, Panel, StatChip } from './ui';
import { UmaAvatar } from './GameVisuals';

import ChampionsInheritancePlan from './ChampionsInheritancePlan';
import DynamicChampionsGuide from './DynamicChampionsGuide';
import { CmAptitudeRanks } from './CmEssentialPlan';
import { createCmRacePreset } from '../engine/cmRacePreset';
import { PISCES_SKILL_BUILDS } from '../data/championsPiscesRecipes';
import { CmDebuffSkillPlan, CmDebuffTargetSkills, CmDeckRecipes, CmSkillsNotes, CmTrackSkills } from './ChampionsBuildDetails';
import { CourseMapInspector } from './ChampionsCourseMap';
import { findUmalatorCourse } from '../engine/umalatorRace';
import { PISCES_BUILDS, PISCES_DEBUFFS } from '../data/championsMeetingBuilds';
import {
  CM_CALENDAR_SOURCE, resolveCmEditions, CM_GUIDE_SOURCE, CM_PLANS, CM_STYLES,
  cmBucket, cmStatus, getCmRecommendations,
} from '../data/championsMeetingEditions';

const FILTERS = [
  ['upcoming', 'Atual e próximas'],
  ['projection', 'Projeções'],
  ['history', 'Histórico Global'],
];
const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const brazilTimeFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  hourCycle: 'h23', timeZone: 'America/Sao_Paulo',
});
const conditionFields = [
  ['turn', 'Sentido'], ['courseLayout', 'Traçado'], ['season', 'Estação'],
  ['weather', 'Clima'], ['condition', 'Condição'], ['timeOfDay', 'Período'],
];
const direction = { Left: 'Anti-horário', Right: 'Horário' };
const conditionLabel = { Outer: 'Externo', Afternoon: 'Tarde' };

function SourceLink({ href, children }) {
  return <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-turf hover:underline editorial-accent">
    {children}<ExternalLink className="size-3 shrink-0" aria-hidden="true" />
  </a>;
}

function UmaList({ list, label, empty, builds = {}, skillBuilds = {}, inheritanceStyle, catalog, onUseBuild, onSeeDeck }) {
  return <div className="space-y-2 min-w-0">
    <h4 className="font-extrabold text-ink">{label}</h4>
    {!list.length && <p className="text-sm text-ink-secondary">{empty}</p>}
    <ul className="space-y-2">
      {list.map(({ uma, reason, grades, owned }) => <li key={uma.id} className="rounded-control border border-line bg-subsurface p-2.5">
        <div className="flex gap-2.5 items-start">
          <UmaAvatar master={uma} size="sm" />
          <div className="min-w-0">
            <p className="font-bold text-sm text-ink">{uma.name} <span className="font-normal text-ink-secondary">· {uma.title}</span></p>
            <p className="text-xs text-ink-muted">Piso: {grades[0] || '—'} · Distância: {grades[1] || '—'} · Estilo: {grades[2] || '—'}{owned ? ' · No inventário' : ''}</p>
            <p className="mt-1 text-sm text-ink-secondary">{reason}</p>
          </div>
        </div>
        {!builds[uma.id] && onUseBuild && <Button size="xs" variant="tertiary" className="mt-2" onClick={() => onUseBuild(uma.id)}>Testar esta Uma</Button>}
        {!builds[uma.id] && inheritanceStyle && <details className="mt-2 space-y-2 border-t border-line pt-2">
          <summary className="cursor-pointer text-sm font-bold editorial-accent">Ver Parents e Sparks</summary>
          <ChampionsInheritancePlan style={inheritanceStyle} uma={uma} catalog={catalog} />
        </details>}
        {builds[uma.id] && <details className="mt-2 pt-2 border-t border-line space-y-1 text-sm text-ink-secondary">
          <summary className="cursor-pointer font-bold text-turf editorial-accent">Ver build recomendada</summary>
          <p><strong className="text-ink">Treino:</strong> {builds[uma.id][2]}</p>
          <CmSkillsNotes list={skillBuilds[uma.id]} />
          {inheritanceStyle && <ChampionsInheritancePlan style={inheritanceStyle} uma={uma} catalog={catalog} />}
          <div className="flex flex-wrap gap-2">
            {onSeeDeck && <Button size="xs" variant="tertiary" onClick={() => onSeeDeck(uma.id)}>Ver decks desta Uma</Button>}
            {onUseBuild && <Button size="xs" variant="tertiary" onClick={() => onUseBuild(uma.id)}>Usar esta Uma na corrida</Button>}
          </div>
        </details>}
      </li>)}
    </ul>
  </div>;
}

function EditionDetail({ repo, edition, now, style, setStyle, allMasterUmas, ownedUmas, allMasterCards, ownedCards, ownedParents, onOpenRaceLab, restore }) {
  const [deckFocus, setDeckFocus] = useState(restore?.umaId ? {umaId:restore.umaId,mode:style} : null);
  const deckArea = React.useRef(null);
  const focusDeck = (umaId, mode = style) => {
    setDeckFocus({ umaId, mode });
    deckArea.current?.focus({ preventScroll: true });
    deckArea.current?.scrollIntoView({ block: 'start' });
  };
  const chooseRace = (umaId, selectedStyle = style, role = 'race', preset = null) => {
    const uma=allMasterUmas.find(u=>u.id===umaId);
    const prepared=preset || (uma&&CM_PLANS[edition.number] ? createCmRacePreset({repo,edition,uma,style:selectedStyle,role,ownedUmas,ownedCards,ownedParents}) : null);
    onOpenRaceLab({ editionNumber: edition.number, umaId, style: selectedStyle, role, ...(prepared?{preset:prepared}:{}) });
  };
  const plan = CM_PLANS[edition.number];
  const match = findUmalatorCourse(edition);
  const training = plan?.byStyle[style];
  const inheritanceStyle = edition.number === 23 ? style : undefined;
  const builds = edition.number === 23 ? PISCES_BUILDS[style] : undefined;
  const { global, inventory, alternatives } = getCmRecommendations({ edition, style, umas: allMasterUmas, ownedUmas });
  const skillBuilds = edition.number === 23 ? PISCES_SKILL_BUILDS[style] : undefined;
  const deckStyle = deckFocus?.mode || style;
  const deckUmas = deckStyle === 'debuff'
    ? PISCES_DEBUFFS.flatMap(({ umaId }) => allMasterUmas.filter((uma) => uma.id === umaId))
    : [...new Map([...global, ...alternatives].map(({ uma }) => [uma.id, uma])).values()];
  const deckUma = deckUmas.find((uma) => uma.id === deckFocus?.umaId) || deckUmas[0];
  return <Panel as="article" className="p-3 sm:p-5 space-y-5 min-w-0" aria-label={edition.name + ' · edição ' + edition.number}>
    <div className="flex flex-wrap justify-between items-start gap-3">
      <div>
        <p className="text-sm font-bold text-ink-secondary">CM {edition.number} · {cmStatus(edition, now)}</p>
        <h3 className="font-display text-xl font-extrabold text-ink">{edition.name}</h3>
        <p className="text-sm text-ink-secondary">{edition.track} · {edition.meters} m · {edition.surface} · {edition.distance}</p>
        {edition.start && edition.end && <p className="text-xs text-ink-muted">{dateFormat.format(Date.parse(edition.start))} a {dateFormat.format(Date.parse(edition.end))} (UTC)</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {match && <Button variant="primary" className="theme-action" onClick={() => chooseRace(null)}>Simular nesta pista <ArrowRight className="size-4" aria-hidden="true" /></Button>}
      </div>
    </div>
    {edition.region === 'global' && edition.scheduleComplete === false && (
      <Panel as="section" variant="subpanel" className="p-3 space-y-2" aria-label="Calendário anunciado">
        <h4 className="font-extrabold text-ink">Calendário anunciado · horário de Brasília</h4>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
          <div className="rounded-control border border-line bg-surface p-2">
            <dt className="text-xs font-bold text-ink-secondary">Seleção de liga</dt>
            <dd className="font-extrabold text-ink">{brazilTimeFormat.format(Date.parse(edition.leagueSelection))}</dd>
          </div>
          <div className="rounded-control border border-line bg-surface p-2">
            <dt className="text-xs font-bold text-ink-secondary">Round 1</dt>
            <dd className="font-extrabold text-ink">{brazilTimeFormat.format(Date.parse(edition.start))}</dd>
          </div>
        </dl>
        {edition.estimatedEnd && !edition.end && <p className="text-xs text-ink-secondary">
          Encerramento estimado: {brazilTimeFormat.format(Date.parse(edition.estimatedEnd))}. Não confirmado pela Cygames.
          {edition.estimateSource && <> <SourceLink href={edition.estimateSource}>Fonte da estimativa</SourceLink></>}
        </p>}
        <p className="text-xs text-ink-secondary">O calendário completo das próximas rodadas ainda será divulgado.</p>
      </Panel>
    )}
    {edition.region === 'jp' && <p className="rounded-control border border-line bg-subsurface p-3 text-sm text-ink-secondary">
      Referência do Japão. Pista e formato podem mudar no Global; ainda sem data confirmada.
    </p>}
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {conditionFields.filter(([field]) => edition[field]).map(([field, label]) => (
        <span key={field} className="rounded-chip border border-line bg-subsurface px-2 py-1 text-ink-secondary">
          <strong className="text-ink">{label}:</strong> {field === 'turn' ? direction[edition[field]] : conditionLabel[edition[field]] || edition[field]}
        </span>
      ))}
    </div>
    {match && (plan?.course
      ? <CourseMapInspector key={edition.number} edition={edition} course={match.course} courseId={match.id} notes={plan.course.marks} />
      : <details className="space-y-2"><summary className="cursor-pointer text-sm font-bold text-turf">Ver mapa por distância percorrida</summary>
          <CourseMapInspector key={edition.number} edition={edition} course={match.course} courseId={match.id} />
        </details>)}
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {edition.notice && <SourceLink href={edition.notice}>Aviso oficial da Cygames</SourceLink>}
      {edition.noticeMirror && <SourceLink href={edition.noticeMirror}>{edition.scheduleComplete === false ? 'Espelho do anúncio de horários confirmados' : 'Aviso com horários das rodadas'}</SourceLink>}
      <SourceLink href={edition.mapUrl}>Ficha e mapa da prova</SourceLink>
    </div>
    <div className="space-y-2">
      <h4 className="font-extrabold text-ink">Estilo de corrida</h4>
      <div role="group" aria-label="Estilo de corrida" className="flex flex-wrap gap-2">
        {CM_STYLES.map(([key, label]) => <Button key={key} variant="tertiary" className="theme-choice" aria-pressed={style === key} onClick={() => { setDeckFocus(null); setStyle(key); }}>{label}</Button>)}
      </div>
      <p className="text-xs text-ink-muted">O Simulador de Corridas usa o traçado, as condições e o estilo escolhido para esta edição.</p>
    </div>
    {(training || cmBucket(edition, now) === 'history') && <CmAptitudeRanks edition={edition} style={style} uma={training && deckStyle!=='debuff' ? deckUma : undefined}/>}
    {training ? <>
      <section className="space-y-2">
        <h4 className="font-extrabold text-ink">Treino · {plan.label}</h4>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Object.entries({ Speed: training.speed, Stamina: training.stamina, Power: training.power, Wit: training.wit }).map(([stat, target]) => (
            <div key={stat} className="min-w-0 space-y-1.5 rounded-control border border-line bg-subsurface p-2">
              <dt><StatChip stat={stat} label={stat} className="race-stat-label max-w-full [&>img]:size-5" /></dt>
              <dd className="pl-1 text-sm font-extrabold tabular-nums text-ink">{target}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-ink-secondary">{plan.note}</p>
        <p className="text-sm text-ink-secondary">{training.tips}</p>
      </section>
      {edition.number === 23 ? <CmTrackSkills key={style} style={style} /> : <section className="space-y-2">
        <h4 className="font-extrabold text-ink">Skills que encaixam na pista</h4>
        <ul className="space-y-1 text-sm text-ink-secondary">{training.skills.map(([skill, why]) => <li key={skill}><strong className="text-ink">{skill}:</strong> {why}</li>)}</ul>
      </section>}
      <section aria-label="Comparação com inventário" className="grid gap-4 sm:grid-cols-2">
        <UmaList list={global} builds={builds} skillBuilds={skillBuilds} inheritanceStyle={inheritanceStyle} catalog={allMasterUmas} onSeeDeck={focusDeck} onUseBuild={chooseRace} label="Melhores opções do Global" empty="Nenhuma opção editorial disponível para este estilo." />
        <div className="space-y-4">
          <UmaList list={inventory} builds={builds} skillBuilds={skillBuilds} inheritanceStyle={inheritanceStyle} catalog={allMasterUmas} onSeeDeck={focusDeck} onUseBuild={chooseRace} label="Melhores opções do seu inventário" empty={ownedUmas.length ? 'Você não possui nenhuma das variantes recomendadas para este estilo.' : 'Adicione suas Umas ao inventário para comparar.'} />
          {!!alternatives.length && <UmaList list={alternatives} inheritanceStyle={inheritanceStyle} catalog={allMasterUmas} onUseBuild={match ? chooseRace : null} label="Outras Umas com aptidão B ou melhor" />}
        </div>
      </section>
      {edition.number === 23 && <div ref={deckArea} tabIndex={-1} className="min-w-0 scroll-mt-28 space-y-2">
        {deckStyle === 'debuff' && <Button size="xs" variant="tertiary" onClick={() => setDeckFocus(null)}>Voltar aos decks de corrida</Button>}
        <CmDeckRecipes repo={repo} edition={edition} key={deckStyle} style={deckStyle} uma={deckUma} eligibleUmas={deckUmas}
          onPickUma={(umaId) => setDeckFocus({ umaId, mode: deckStyle })} cards={allMasterCards} ownedCards={ownedCards} ownedUmas={ownedUmas} ownedParents={ownedParents} onUseBuild={chooseRace} />
      </div>}
      <details className="group min-w-0 rounded-card border border-line bg-subsurface">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2.5 rounded-control px-3 py-2.5 marker:hidden [&::-webkit-details-marker]:hidden sm:px-4">
          <span className="grid size-8 shrink-0 place-items-center rounded-chip border border-line bg-surface text-[var(--theme-accent)]">
            <Crosshair className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold text-ink">Build de debuff</span>
            <span className="block text-xs text-ink-secondary">Apoio para a terceira vaga</span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-ink-secondary transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="cm-debuff-layout min-w-0 space-y-3 border-t border-line px-2.5 py-3 sm:px-4">
          <p className="text-sm text-ink-secondary">Escolha esse papel se você já tem duas Umas com chance de ganhar. Não é uma recomendação de terceira corredora para vitória.</p>
          <div className="cm-debuff-builds grid min-w-0 items-start gap-2.5">
            {PISCES_DEBUFFS.map(({ umaId, use }) => {
              const uma = allMasterUmas.find((item) => item.id === umaId);
              if (!uma) return null;
              return <article key={umaId} aria-label={uma.name + ": build de debuff"} className="min-w-0 space-y-2.5 rounded-control border border-line bg-surface p-2.5 text-sm text-ink-secondary sm:p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="shrink-0"><UmaAvatar master={uma} size="sm" /></span>
                  <div className="min-w-0">
                    <p className="break-words font-bold text-ink">{uma.name}</p>
                    <p className="break-words text-xs">{uma.title}{ownedUmas.some((item) => item.umaId === umaId) ? " · No inventário" : ""}</p>
                  </div>
                </div>
                <p>{use}</p>
                <CmDebuffSkillPlan umaId={umaId} list={PISCES_SKILL_BUILDS.debuff[umaId]} />
                {inheritanceStyle && <ChampionsInheritancePlan style="debuff" uma={uma} catalog={allMasterUmas} />}
                <div className="flex flex-wrap items-start gap-1.5 border-t border-line pt-2.5">
                  <Button size="xs" variant="tertiary" onClick={() => focusDeck(umaId, "debuff")}>Ver decks de debuff</Button>
                  <Button size="xs" variant="tertiary" onClick={() => chooseRace(uma.id, "LateBloomer", "debuff")}>Testar debuff na corrida</Button>
                </div>
              </article>;
            })}
          </div>
          <CmDebuffTargetSkills />
        </div>
      </details>
      <SourceLink href={CM_GUIDE_SOURCE}>Referência de treino e do traçado</SourceLink>
    </> : cmBucket(edition, now) !== 'history' && repo ? <DynamicChampionsGuide key={edition.number} repo={repo} edition={edition} style={style} ownedUmas={ownedUmas} ownedCards={ownedCards} ownedParents={ownedParents} allMasterUmas={allMasterUmas} onUseUma={match ? chooseRace : null} restore={restore} /> : <p className="rounded-control border border-line bg-subsurface p-3 text-sm text-ink-secondary">
      {edition.region === 'jp' ? 'Treino e Umas recomendadas entram depois de confirmar as condições e o elenco disponíveis no Global.'
        : cmBucket(edition, now) === 'history' ? 'Ficha histórica da corrida. Sem ranking de Umas da época verificado aqui; o catálogo atual não substitui a lista disponível naquela edição.'
        : 'Pista e condições confirmadas. Você já pode consultar o traçado ou testar a corrida. O guia de builds, habilidades e Umas será incluído quando houver curadoria verificada para esta edição.'}
    </p>}
  </Panel>;
}

export default function ChampionsMeetingEditionsPanel({ repo, allMasterUmas = [], ownedUmas = [], allMasterCards = [], ownedCards = [], ownedParents = [], onOpenRules, onOpenRaceLab, onOpenCalendar, restore }) {
  const calendar = repo?.getDataSnapshot?.('championsCalendar') || null;
  const editions = React.useMemo(()=>resolveCmEditions(calendar),[calendar]);
  const [now, setNow] = useState(() => Date.now());
  const [filter, setFilter] = useState(() => {
    const previous = editions.find((edition) => edition.number === restore?.editionNumber);
    return previous ? cmBucket(previous, now) : 'upcoming';
  });
  const [selected, setSelected] = useState(restore?.editionNumber ?? null);
  const [year, setYear] = useState('all');
  const [style, setStyle] = useState(restore?.style ?? 'PaceChaser');
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const selectedEdition = editions.find(e=>e.number===selected);
  const activeFilter = selectedEdition ? cmBucket(selectedEdition,now) : filter;
  const subset = editions.filter(edition=>cmBucket(edition,now)===activeFilter);
  const visible = activeFilter === 'history' ? subset.filter(edition=>year==='all' || edition.start.startsWith(year)).reverse() : subset;
  const edition = visible.find((item) => item.number === selected) || visible[0];
  const id = 'cm-edition-detail';
  return <div className="space-y-4" data-scenario="scenario_grandmasters">
    <Panel as="section" className="p-3 sm:p-5 space-y-3">
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-xl font-display font-extrabold text-ink"><Trophy className="editorial-icon size-5 text-turf" aria-hidden="true" /> Champions Meeting · Edições</h2>
          <p className="text-sm text-ink-secondary">Consulte pistas, escolha o que treinar e compare as Umas que você tem.</p>
        </div>
        <div className="flex flex-wrap gap-1.5"><Button variant="tertiary" onClick={onOpenRules}>Como funciona o modo</Button>{onOpenCalendar && <Button variant="tertiary" onClick={onOpenCalendar}>Calendário Global</Button>}</div>
      </div>
      <div role="group" aria-label="Calendário de Champions Meeting" className="flex flex-wrap gap-2">
        {FILTERS.map(([key, label]) => <Button key={key} variant="tertiary" className="theme-choice"
          aria-pressed={activeFilter === key} onClick={() => { setFilter(key); setSelected(null); }}>{label} ({editions.filter((item) => cmBucket(item, now) === key).length})</Button>)}
      </div>
      <SourceLink href={CM_CALENDAR_SOURCE}>Fonte do calendário e das pistas</SourceLink>
      {calendar?.updatedAt && <p className="text-xs text-ink-muted">Calendário sincronizado: {dateFormat.format(Date.parse(calendar.updatedAt))}. Projeções do JP continuam separadas.</p>}
    </Panel>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start">
      <Panel as="section" accent="none" className="p-3 space-y-2" aria-label="Lista de edições">
        {activeFilter === 'history' && <label className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
          Ano <select value={year} onChange={(event) => { setYear(event.target.value); setSelected(null); }} className="rounded-control border border-line bg-surface p-1 text-ink">
            <option value="all">Todos</option>
            {[...new Set(subset.map((item) => item.start.slice(0, 4)))].sort().reverse().map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>}
        {!edition && <p className="text-sm text-ink-secondary">Nenhuma edição confirmada em aberto neste catálogo. Consulte as projeções ou os avisos no jogo.</p>}
        <ul className="space-y-1 max-h-64 lg:max-h-[38rem] overflow-y-auto pr-1">
          {visible.map((item) => <li key={item.number}>
            <button type="button" onClick={() => {
              setSelected(item.number);
              if (window.matchMedia('(max-width: 1023px)').matches) {
                const detail = document.getElementById(id);
                detail?.focus({ preventScroll: true });
                detail?.scrollIntoView({ block: 'start' });
              }
            }} aria-pressed={edition?.number === item.number} aria-controls={id}
              className="theme-choice w-full rounded-control border border-line bg-subsurface p-2 text-left">
              <span className="block text-sm font-bold text-ink">CM {item.number} · {item.name}</span>
              <span className="block text-xs text-ink-secondary">{item.track} · {item.meters} m · {item.surface}{item.start ? ' · ' + dateFormat.format(Date.parse(item.start)) : ''}</span>
            </button>
          </li>)}
        </ul>
      </Panel>
      <div id={id} tabIndex={-1} className="min-w-0 scroll-mt-24">
        {edition && <EditionDetail repo={repo} key={edition.number} edition={edition} now={now} restore={restore?.editionNumber===edition.number ? restore : null} allMasterCards={allMasterCards} ownedCards={ownedCards} ownedParents={ownedParents} style={style} setStyle={setStyle} allMasterUmas={allMasterUmas} ownedUmas={ownedUmas} onOpenRaceLab={onOpenRaceLab} />}
      </div>
    </div>
  </div>;
}
