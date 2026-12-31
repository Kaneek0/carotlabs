import AnimatedSelect from './ui/AnimatedSelect';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import { UmaAvatar } from './GameVisuals';
import { Button, Panel, Input, StatChip } from './ui';
import { CourseTimeline } from './ChampionsCourseMap';
import RaceSkillPicker from './RaceSkillPicker';
import { getRacePhase } from '../engine/courseMapProfile';
import { CM_PLANS, CM_STYLES } from '../data/championsMeetingEditions';
import {
  RACE_STATS, clampRaceStat, findUmalatorCourse,
  getUmalatorUnique, raceMessage, readRace, raceFrame, raceSkillName, RACE_SKILLS,
} from '../engine/umalatorRace';

const estimate = (text, fallback) => Number(String(text || '').split('–')[0]) || fallback;
const clock = (s) => {
  const hundredths = Math.round(s * 100);
  return Math.floor(hundredths / 6000) + ':' + ((hundredths % 6000) / 100).toFixed(2).padStart(5, '0');
};
const grades = ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const raceMarkerText = ['text-stat-speed-text', 'text-stat-guts-text'];
const laneColors = ['bg-stat-speed-text', 'bg-stat-guts-text'];


function createSlot(edition, uma, style) {
  const targets = CM_PLANS[edition.number]?.byStyle[style];
  const defaultStamina = { Sprint: 450, Mile: 600, Medium: 800, Long: 1200 };
  return {
    umaId: uma.id, style, includeUnique: true, starCount: Math.max(3, uma.baseRarity || 3), uniqueLv: 1, skillIds: [], aptitudes: {},
    stats: { speed: estimate(targets?.speed, 1350), stamina: estimate(targets?.stamina, defaultStamina[edition.distance]),
      power: estimate(targets?.power, 1100), guts: 650, wisdom: estimate(targets?.wit, 1000) },
  };
}

function EntrantForm({ slot, update, pool, edition, index, locked }) {
  const uma = pool.find((candidate) => candidate.id === slot.umaId) ?? pool[0];
  const unique = getUmalatorUnique(uma, slot.starCount);
  const aptitudeList = [
    ['surface', 'Piso', uma.surfaceAptitude?.[edition.surface]],
    ['distance', 'Distância', uma.distanceAptitude?.[edition.distance]],
    ['style', 'Estilo', uma.styleAptitude?.[slot.style === 'Runaway' ? 'FrontRunner' : slot.style]],
  ];
  return <fieldset disabled={locked} className="min-w-0 rounded-card border border-line bg-subsurface p-3 space-y-2">
    <legend className="px-1 text-xs font-extrabold text-ink">{index === 0 ? 'Corredora A' : 'Corredora B'}</legend>
    <div className="flex items-center gap-2">
      <UmaAvatar key={uma.id} master={uma} size="xs" />
      <label className="min-w-0 w-full text-xs font-bold text-ink">
        Variante
        <AnimatedSelect aria-label={'Variante ' + (index + 1)} className="w-full" value={uma.id} onChange={(e) => {
          const next = pool.find((entry) => entry.id === e.target.value);
          const bestStyle = CM_STYLES.find(([id]) => ['S', 'A'].includes(next.styleAptitude?.[id]))?.[0] || slot.style;
          update(createSlot(edition, next, bestStyle));
        }}>
          {pool.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {entry.title}</option>)}
        </AnimatedSelect>
      </label>
    </div>
    <label className="block text-xs font-bold text-ink">Estilo
      <AnimatedSelect aria-label={'Estilo ' + (index + 1)} className="w-full" value={slot.style} onChange={(e) => update({ ...slot, style: e.target.value, aptitudes: { ...slot.aptitudes, style: undefined } })}>
        {CM_STYLES.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </AnimatedSelect>
    </label>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {RACE_STATS.map(([id, label]) => <label key={id} className="flex min-w-0 flex-col items-start gap-1.5">
        <StatChip stat={id} label={label} className="race-stat-label max-w-full [&>img]:size-5" />
        <Input aria-label={label + ' ' + (index + 1)} className="w-full min-w-0" type="number" min="1" max="2500" value={slot.stats[id]}
          onChange={(e) => update({ ...slot, stats: { ...slot.stats, [id]: e.target.value } })}
          onBlur={() => { if (Number(slot.stats[id]) !== clampRaceStat(slot.stats[id])) update({ ...slot, stats: { ...slot.stats, [id]: clampRaceStat(slot.stats[id]) } }); }} />
      </label>)}
    </div>
    <details className="text-xs text-ink-secondary">
      <summary className="cursor-pointer font-bold text-ink">Aptidões e Unique</summary>
      <div className="mt-2 space-y-2">
        <div className="grid grid-cols-3 gap-1">
          {aptitudeList.map(([id, label, raw]) => <label key={id}>{label}
            <AnimatedSelect aria-label={'Aptidão '+label+' '+(index+1)} className="w-full" value={slot.aptitudes[id] || raw || 'G'} onChange={(e) => update({ ...slot, aptitudes: { ...slot.aptitudes, [id]: e.target.value } })}>
              {grades.map((g) => <option key={g} value={g}>{g}</option>)}
            </AnimatedSelect>
          </label>)}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label>Estrelas
            <AnimatedSelect aria-label={'Estrelas ' + (index + 1)} value={slot.starCount} onChange={(e) => update({ ...slot, starCount: Number(e.target.value), uniqueLv: 1 })}>
              {[1,2,3,4,5].filter((v) => v >= (uma.baseRarity || 1)).map((v) => <option key={v} value={v}>{v}★</option>)}
            </AnimatedSelect>
          </label>
          <label>Nível da Unique
            <AnimatedSelect aria-label={'Nível da Unique ' + (index + 1)} disabled={!unique || !slot.includeUnique || slot.starCount < 3} value={slot.uniqueLv}
              onChange={(e) => update({ ...slot, uniqueLv: Number(e.target.value) })}>
              {[1,2,3,4,5,6].map((v) => <option key={v} value={v}>{v}</option>)}
            </AnimatedSelect>
          </label>
        </div>
        {unique && <label className="flex items-center gap-2"><input type="checkbox" checked={slot.includeUnique}
          onChange={(e) => update({ ...slot, includeUnique: e.target.checked, skillIds: e.target.checked ? slot.skillIds.filter((id) => id !== unique.id) : slot.skillIds })} /> Unique própria: {unique.name}</label>}
      </div>
    </details>
    <RaceSkillPicker number={index + 1} ids={slot.skillIds} onChange={(ids) => update({ ...slot, skillIds: ids })}
      nativeId={slot.includeUnique && unique ? unique.id : null} umaName={uma.name} />
  </fieldset>;
}

function TrackReplay({ course, courseId, result, runners, elapsed }) {
  const distance = course.distance;
  const frames = result ? result.runners.map((r) => raceFrame(r, distance, elapsed)) : [];
  return <div className="space-y-2">
    <figure className="rounded-card border border-line bg-subsurface p-3 sm:p-4 space-y-2">
      <figcaption>
        <h5 className="font-extrabold text-ink">Mapa da corrida</h5>
        <p className="text-xs text-ink-secondary">Posição no percurso, não raia real. Elevação ampliada.</p>
      </figcaption>
      <CourseTimeline course={course} courseId={courseId} markers={frames} ariaLabel="Diagrama da elevação, retas, curvas e início da fase final" />
      {result && <p className="text-xs text-ink-secondary">
        <strong className="text-ink">{elapsed >= result.duration ? 'Corrida concluída' : getRacePhase(distance, Math.max(...frames.map((frame) => frame.meters))).label}</strong>
        {elapsed < result.duration && ' · Fase da líder'}
        {' · '}{frames.map((frame, i) => (i === 0 ? 'A: ' : 'B: ') + runners[i].uma.name).join(' · ')}
      </p>}
    </figure>
    {!!result && <div className="space-y-2" aria-label="Posições da corrida">
      {frames.map((frame, i) => {
        const runner = result.runners[i];
        const latestSkill = [...runner.events].filter(([, windows]) => Array.isArray(windows) && windows.some(([m, end]) => frame.meters >= m && (end < 0 || frame.meters <= end))).map(([id]) => raceSkillName(id)).filter(Boolean);
        return <div key={i} className="rounded-control border border-line bg-subsurface p-2 space-y-1">
          <div className="flex flex-wrap justify-between gap-1 text-xs text-ink-secondary">
            <strong className={raceMarkerText[i]}>{i === 0 ? 'A' : 'B'} · {runners[i].uma.name}</strong>
            <span>{elapsed >= runner.finish ? 'Chegada: ' + clock(runner.finish) : Math.round(frame.meters) + ' m · ' + Math.max(0, frame.speed || 0).toFixed(1) + ' m/s · ' + Math.max(0, Math.round(frame.hp || 0)) + ' HP'}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-pill bg-surface" aria-hidden="true">
            <div className={'h-full rounded-pill ' + laneColors[i]} style={{ width: (100 * frame.meters / distance) + '%' }} />
          </div>
          {latestSkill.length > 0 && elapsed < runner.finish && <p className="text-xs text-ink-secondary">Em efeito: {latestSkill.join(', ')}</p>}
        </div>;
      })}
    </div>}
  </div>;
}

const PISCES_RACE_SKILLS = {
  uma_100602: ['201352', '200352', '201571'],
  uma_106001: ['201161', '201441'],
  uma_101101: ['201151'],
  uma_103201: ['200491'],
};

export default function ChampionsRaceReplay({ edition, allMasterUmas, seedUmas, initialStyle, forcedUmaId, forcedStarCount, presetRole, recommendedPreset, draftSlots, onDraftChange }) {
  const pool = useMemo(() => allMasterUmas.filter((uma) => uma.server === 'global' && /^\d{6}$/.test(String(uma.rawId)))
    .sort((a,b) => a.name.localeCompare(b.name) || a.title.localeCompare(b.title)), [allMasterUmas]);
  const match = findUmalatorCourse(edition);
  const [slots, setSlots] = useState(() => {
    if (pool.length < 2) return [];
    if (draftSlots?.length === 2 && draftSlots.every((slot) => pool.some((uma) => uma.id === slot.umaId))) return draftSlots;
    const a = pool.find((u) => u.id === forcedUmaId) || pool.find((u) => u.id === seedUmas[0]?.id) || pool.find((u) => u.id === 'uma_103201') || pool[0];
    const b = pool.find((u) => u.id !== a.id && seedUmas.some((seed) => seed.id === u.id)) || pool.find((u) => u.id !== a.id && u.distanceAptitude?.[edition.distance] === 'A' && u.surfaceAptitude?.[edition.surface] === 'A' && u.styleAptitude?.[initialStyle] === 'A') || pool.find((u) => u.id !== a.id);
    const bStyle = initialStyle === 'Runaway' && seedUmas.some((seed) => seed.id === b.id) ? 'Runaway'
      : ['S', 'A'].includes(b.styleAptitude?.[initialStyle]) ? initialStyle
      : CM_STYLES.find(([id]) => ['S', 'A'].includes(b.styleAptitude?.[id]))?.[0] || initialStyle;
    const left = createSlot(edition, a, initialStyle);
    if (forcedUmaId === a.id && Number.isInteger(forcedStarCount) && forcedStarCount >= (a.baseRarity || 1) && forcedStarCount <= 5) left.starCount = forcedStarCount;
    if (edition.number === 23 && (!['uma_101101','uma_106001'].includes(a.id) || presetRole === 'debuff')) {
      left.skillIds = PISCES_RACE_SKILLS[a.id] || [];
    }
    if (recommendedPreset?.umaId===a.id && recommendedPreset.editionNumber===edition.number && recommendedPreset.style===initialStyle) {
      Object.assign(left,{stats:Object.fromEntries(RACE_STATS.map(([key])=>[key,clampRaceStat(recommendedPreset.stats?.[key] ?? left.stats[key])])),aptitudes:{...recommendedPreset.aptitudes},
        skillIds:[...new Set(recommendedPreset.skillIds||[])].filter(id=>RACE_SKILLS.has(id)),includeUnique:true});
    }
    return [left, createSlot(edition, b, bStyle)];
  });
  const workerRef = useRef(null);
  const timerRef = useRef(null);
  const [result, setResult] = useState(null);
  const [raceSlots, setRaceSlots] = useState([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [rate, setRate] = useState(8);
  const duration = result?.duration ?? 0;

  const done = !!result && elapsed >= duration;
  useEffect(() => () => {
    workerRef.current?.terminate();
    window.clearTimeout(timerRef.current);
  }, []);
  useEffect(() => {
    if (!running || !duration || done) return;
    let previous = performance.now();
    const tick = window.setInterval(() => {
      const now = performance.now();
      const jump = (now - previous) / 1000 * rate;
      previous = now;
      setElapsed((value) => Math.min(duration, value + jump));
    }, 33);
    return () => window.clearInterval(tick);
  }, [running, rate, duration, done]);

  const start = () => {
    workerRef.current?.terminate();
    const selected = slots.map((slot) => ({ ...slot, uma: pool.find((u) => u.id === slot.umaId) }));
    const msg = raceMessage(edition, selected);
    if (!msg) return;
    setError(''); setPending(true); setResult(null); setRunning(false); setElapsed(0);
    let worker;
    const fail = () => {
      worker?.terminate();
      window.clearTimeout(timerRef.current);
      workerRef.current = null;
      setPending(false);
      setError('O motor não conseguiu simular esta combinação.');
    };
    try {
      worker = new Worker(import.meta.env.BASE_URL + 'vendor/umalator/simulator.worker.js');
      workerRef.current = worker;
      timerRef.current = window.setTimeout(fail, 8000);
      worker.onerror = fail;
      worker.onmessage = ({ data }) => {
        try {
          const outcome = readRace(data.results, edition.meters);
          worker.terminate(); window.clearTimeout(timerRef.current); workerRef.current = null;
          setRaceSlots(selected); setResult(outcome); setPending(false);
          setRunning(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch { fail(); }
      };
      worker.postMessage(msg);
    } catch { fail(); }
  };

  return <Panel as="section" accent="scenario" className="p-3 space-y-3" aria-label="Simulador de corrida">
    <h4 className="flex items-center gap-2 font-extrabold text-ink"><Flag className="size-4 editorial-icon" aria-hidden="true" /> Simulador de corrida</h4>
    <p className="text-sm text-ink-secondary">Compare duas builds no navegador. A simulação estima trajetórias e efeitos, sem reproduzir toda a dinâmica do pelotão do jogo.</p>
    {!match || slots.length !== 2 ? <p className="text-sm text-ink-secondary">O motor Global não tem um traçado inequívoco para esta edição. Não substituímos por outra pista.</p> : <>
      {(!edition.condition || !edition.weather || !edition.season) && <p className="text-xs text-ink-secondary">
        Condições não listadas nesta projeção usam Firm, Sunny ou Spring como padrão de simulação, sem confirmar o evento.
      </p>}
      <p className="text-xs text-ink-muted">Os atributos iniciais são exemplos de treino, não os stats das suas Veteranas. A simulação padrão usa Great Mood e semente fixa para comparar mudanças.</p>
      {recommendedPreset && <p className="text-xs editorial-accent" data-testid="cm-imported-preset">Build recomendada importada · {recommendedPreset.skillIds.length} skills extras iniciais{recommendedPreset.plannedSkillIds?.length?' · algumas fontes ainda precisam ser obtidas durante o treino':''}. A seleção e os atributos podem ser editados.</p>}
      <div className="grid items-start gap-3 md:grid-cols-2">
        {slots.map((slot,i) => <EntrantForm key={i} slot={slot} update={(value) => {
          const next = slots.map((entry, idx) => i === idx ? value : entry);
          setSlots(next); onDraftChange?.(next); setResult(null); setRunning(false); setElapsed(0);
        }} pool={pool} edition={edition} index={i} locked={pending} />)}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <Button size="sm" className="theme-action race-controls-action" onClick={start} disabled={pending}>{pending ? 'Calculando…' : 'Simular corrida'}</Button>
        {result && <Button size="sm" variant="tertiary" className="race-controls-action" onClick={() => {
          if (done) { setElapsed(0); setRunning(true); } else setRunning(!running);
        }}>{done ? 'Rever corrida' : running ? 'Pausar' : 'Reproduzir'}</Button>}
        <div className="min-w-24 space-y-1">
          <div className="text-xs font-bold text-ink">Velocidade</div>
          <AnimatedSelect className="race-controls-action py-1.5" aria-label="Velocidade de reprodução" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
          {[1, 2, 4, 8, 16].map((v) => <option key={v} value={v}>{v}×</option>)}
        </AnimatedSelect></div>
        {result && <span className="self-end pb-2 text-xs font-bold text-ink-secondary tabular-nums" aria-label="Tempo simulado">{clock(elapsed)}</span>}
      </div>
      {error && <p role="alert" className="text-sm text-sakura">{error} Tente rodar novamente ou ajustar a build.</p>}
      {result && <label className="block space-y-1 text-xs font-bold text-ink">
        Posição no replay
        <input type="range" min="0" max={Math.ceil(duration * 100)} value={done ? Math.ceil(duration * 100) : Math.floor(elapsed * 100)}
          aria-valuetext={clock(elapsed)}
          onChange={(event) => { setRunning(false); setElapsed(Math.min(duration, Number(event.target.value) / 100)); }}
          className="block w-full" />
      </label>}
      <TrackReplay result={result} runners={raceSlots} elapsed={elapsed} course={match.course} courseId={match.id} />
      {done && <p role="status" className="text-sm font-extrabold text-ink">{Math.abs(result.runners[0].finish - result.runners[1].finish) < 0.01
        ? 'Chegada empatada nesta amostra.'
        : 'Melhor tempo nesta amostra: ' + raceSlots[result.runners[0].finish < result.runners[1].finish ? 0 : 1].uma.name + '.'}</p>}
    </>}
  </Panel>;
}
