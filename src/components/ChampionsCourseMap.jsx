import React, { useId, useMemo, useState } from 'react';
import { Button } from './ui';
import { buildCourseProfile, getRacePhases, inspectCourse } from '../engine/courseMapProfile';
import { getUmalatorMap } from '../engine/umalatorRace';

const metersFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

const raceMarkerFill = ['fill-stat-speed-text', 'fill-stat-guts-text'];
const raceMarkerStroke = ['stroke-stat-speed-text', 'stroke-stat-guts-text'];
const RACE_MARKERS = ['A', 'B'];
const metersText = (m) => metersFormat.format(m) + ' m';

function LegendItem({ mark, tone, children }) {
  return <li className="inline-flex items-center gap-1.5">
    <span aria-hidden="true" className={'font-black ' + tone}>{mark}</span>{children}
  </li>;
}

export function CourseTimeline({ course, courseId, markers = [], focus = null, ariaLabel }) {
  const [expanded, setExpanded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const source = getUmalatorMap(courseId);
  const ruler = useId();
  if (!source || imageError) return <p className="text-sm text-ink-secondary">Mapa original indisponível para este percurso. {course.distance} m.</p>;
  const { width, height } = source;
  const x = (m) => width * Math.min(course.distance, Math.max(0,m)) / course.distance;
  const markerX = (m) => Math.max(15, Math.min(width - 15,x(m)));
  return <div className="space-y-2 min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <p className="text-xs font-bold text-ink-secondary">Mapa original do Umalator Global</p>
      <Button size="xs" variant="tertiary" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls={ruler}>
        {expanded ? 'Ajustar à largura' : 'Ampliar mapa'}
      </Button>
    </div>
    <div id={ruler} className="overflow-x-auto rounded-control border border-line" aria-label="Área rolável do mapa" tabIndex={expanded ? 0 : undefined}>
      <div className={'relative w-full ' + (expanded ? 'min-w-[960px]' : '')} role="img" aria-label={ariaLabel}>
        <img src={source.url} alt="" width={width} height={height} className="block w-full h-auto bg-surface"
          loading="lazy" decoding="async" onError={() => setImageError(true)} data-umalator-course={courseId} />
        {(focus !== null || markers.length > 0) && <svg viewBox={'0 0 ' + width + ' ' + height}
          className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          {focus !== null && <g>
            <line x1={x(focus)} x2={x(focus)} y1="4" y2={height} stroke="white" strokeWidth="4.5" />
            <line x1={x(focus)} x2={x(focus)} y1="4" y2={height} stroke="#542f12" strokeWidth="2.2" strokeDasharray="6 5" />
          </g>}
          {markers.map(({ meters }, i) => {
            const cx = markerX(meters);
            const cy = height * (i === 0 ? .16 : .33);
            return <g key={i} data-racer={RACE_MARKERS[i]} data-meters={Math.round(meters)}>
              <line x1={x(meters)} x2={x(meters)} y1={cy} y2={height - 2} stroke="white" strokeWidth="4.5" />
              <line x1={x(meters)} x2={x(meters)} y1={cy} y2={height - 2} className={raceMarkerStroke[i]} strokeWidth="2.4" strokeDasharray={i ? '6 4' : undefined} />
              <circle cx={cx} cy={cy} r="13" className={raceMarkerFill[i]} stroke="white" strokeWidth="2.5" />
              <text x={cx} y={cy + 5} textAnchor="middle" fontSize="15" fontWeight="800" className="fill-current text-surface">{RACE_MARKERS[i]}</text>
            </g>;
          })}
        </svg>}
      </div>
    </div>
    {expanded && <p className="text-xs text-ink-muted">Role o mapa para ver toda a pista.</p>}
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-secondary" aria-label="Legenda do mapa">
      <LegendItem mark="→" tone="text-stat-speed-text">Reta</LegendItem>
      <LegendItem mark="⮌" tone="text-stat-stamina-text">Curva</LegendItem>
      <LegendItem mark="↗" tone="text-stat-stamina-text">Subida</LegendItem>
      <LegendItem mark="↘" tone="text-stat-friend-text">Descida</LegendItem>
    </ul>
  </div>;
}
export function CourseMapInspector({ edition, course, courseId, notes = [] }) {
  const model = useMemo(() => buildCourseProfile(course), [course]);
  const [position, setPosition] = useState(Math.round(edition.meters * 2 / 3));
  const meterId = useId();
  const active = inspectCourse(model, position);
  const phases = getRacePhases(model.distance);
  return <figure className="rounded-card border border-line bg-subsurface p-3 sm:p-4 space-y-3">
    <figcaption className="space-y-0.5">
      <p className="text-xs font-bold uppercase tracking-wider text-turf editorial-accent">Leitura da pista</p>
      <h4 className="font-display font-extrabold text-ink">Mapa por distância percorrida</h4>
      <p className="text-sm text-ink-secondary">{edition.track} · {metersText(model.distance)} · {edition.surface}. Visão linear; elevação ampliada.</p>
    </figcaption>
    <CourseTimeline course={course} courseId={courseId} focus={position} ariaLabel="Pista por distância: retas, subidas e início de late-race" />
    <div className="space-y-1.5">
      <label htmlFor={meterId} className="text-sm font-bold text-ink">Explorar a pista</label>
      <input id={meterId} type="range" min="0" max={model.distance} step="1" value={position}
        aria-valuetext={metersText(position) + ', ' + active.phase.label + ', ' + active.segment}
        onChange={(event) => setPosition(Number(event.target.value))} className="block w-full" />
      <p className="text-sm text-ink-secondary" data-testid="cm-course-selection"><strong className="text-ink">{metersText(active.meters)}</strong> · {active.phase.label} · {active.segment}
        {active.grade ? ' · ' + (active.grade > 0 ? 'Subida ' : 'Descida ') + decimalFormat.format(Math.abs(active.grade)) + '%' : ' · Plano'}</p>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" aria-label="Fases da corrida">
      {phases.map(({ label, from, to }, index) => <button key={label} type="button"
        aria-pressed={active.phase.label === label}
        onClick={() => setPosition(Math.ceil(from))}
        className={'min-h-10 rounded-control border px-2 py-1 text-left text-xs ' + (active.phase.label === label ? 'border-turf bg-surface text-ink' : 'border-line bg-surface text-ink-secondary')}>
        <span className="block font-bold">{label}</span>
        <span>{metersFormat.format(Math.floor(from))}–{metersFormat.format(Math.floor(to))} m</span>
        <span className="sr-only">, fase {index + 1}</span>
      </button>)}
    </div>
    {notes.length > 0 && <div className="space-y-1">
      <h5 className="text-sm font-extrabold text-ink">Pontos importantes</h5>
      <ul className="grid gap-1 sm:grid-cols-2">
        {notes.map(([m, note]) => <li key={m}><Button variant="ghost" size="xs" className="w-full !whitespace-normal justify-start text-left"
          onClick={() => setPosition(m)}><strong className="shrink-0">{metersText(m)}</strong> <span>{note}</span></Button></li>)}
      </ul>
    </div>}
  </figure>;
}
