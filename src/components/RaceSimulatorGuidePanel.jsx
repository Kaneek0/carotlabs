import AnimatedSelect from './ui/AnimatedSelect';
import React from 'react';
import { ArrowLeft, Flag } from 'lucide-react';
import ChampionsRaceReplay from './ChampionsRaceReplay';
import { Button, Panel } from './ui';
import { CM_PLANS } from '../data/championsMeetingEditions';
import { getRaceLabEdition, getRaceLabEditions, FREE_RACE_TRACKS, FREE_RACE_CONDITIONS, getFreeRaceEdition } from '../engine/raceLabFlow';

const formatEdition = (edition) => 'CM ' + edition.number + ' · ' + edition.name + ' · ' + edition.track + ' ' + edition.meters + ' m';

const formatLayout = (layout) => {
  const distance = new Intl.NumberFormat('pt-BR').format(layout.course.distance);
  const surface = layout.course.surface === 2 ? 'Dirt' : 'Turf';
  const variant = layout.label.match(/\(([^)]+)\)/)?.[1];
  const translated = { inner: 'interna', outer: 'externa', 'outer to inner': 'externa → interna' }[variant] || variant;
  return distance + ' m · ' + surface + (translated ? ' · ' + translated : '');
};

export default function RaceSimulatorGuidePanel({ repo, setup, allMasterUmas = [], ownedUmas = [], onChange, onChangeFree, onBack }) {
  const data = repo?.getDataSnapshot?.('championsCalendar') || null;
  const editions = React.useMemo(()=>getRaceLabEditions(data),[data]);
  const cmEdition = getRaceLabEdition(setup.editionNumber, editions);
  const freeEdition = getFreeRaceEdition(setup.courseId, setup.freeConditions);
  const edition = freeEdition || cmEdition;
  const freeTrack = freeEdition && FREE_RACE_TRACKS.find((track) => track.track === freeEdition.track);
  const freeCount = FREE_RACE_TRACKS.reduce((sum, track) => sum + track.layouts.length, 0);
  const style = setup.style || 'PaceChaser';
  const selected = setup.umaId ? allMasterUmas.find((uma) => uma.id === setup.umaId) : null;
  const forcedStarCount = selected ? ownedUmas.find((owned) => owned.umaId === selected.id)?.starUnlock : undefined;
  const seeds = (CM_PLANS[edition.number]?.byStyle[style]?.picks || [])
    .flatMap(({ umaId }) => allMasterUmas.filter((uma) => uma.id === umaId));
  return <div className="space-y-4" data-scenario="scenario_grandmasters">
    <Panel as="section" accent="scenario" className="space-y-3 p-3 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider editorial-accent">
            <Flag className="size-4" aria-hidden="true" /> Corridas de teste · Global
          </p>
          <h3 className="font-display text-xl font-extrabold text-ink">Simulador de Corridas</h3>
          <p className="text-sm text-ink-secondary">Compare duas Umas no mapa da pista. O Simulador de builds continua separado.</p>
        </div>
        {setup.origin && <Button variant="tertiary" size="sm" onClick={onBack}><ArrowLeft className="size-4" aria-hidden="true" /> Voltar à edição</Button>}
      </div>
      {selected && <div className="rounded-control border border-line bg-subsurface p-2.5 text-sm text-ink-secondary">
        <p><strong className="text-ink">Enviada do Champions Meeting:</strong> {selected.name} · {selected.title}
          {setup.role === 'debuff' ? ' · Build de debuff' : ''}.</p>
        <p className="text-xs">{setup.preset ? 'A corredora A recebeu as metas de atributos, aptidões-alvo e skills do CM. É um plano hipotético de treino, não a sua Veterana real.' : 'A Uma entra na posição A. Os atributos são referências de treino, não os stats de uma Veterana. Ajuste-os para testar sua build real.'}</p>
      </div>}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Origem do percurso">
        <Button size="sm" variant="tertiary" className="theme-choice" aria-pressed={!freeEdition}
          onClick={() => { if (freeEdition) onChange(cmEdition.number); }}>Champions Meeting</Button>
        <Button size="sm" variant="tertiary" className="theme-choice" aria-pressed={!!freeEdition}
          onClick={() => { if (!freeEdition) onChangeFree('10504'); }}>Pistas livres</Button>
      </div>
      {freeEdition ? <div className="space-y-2.5" aria-label="Selecionar pista livre">
        <p className="text-xs text-ink-secondary">
          {freeCount} percursos em {FREE_RACE_TRACKS.length} hipódromos disponíveis no catálogo Global do simulador.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="block text-sm font-bold text-ink">Hipódromo
            <AnimatedSelect aria-label="Hipódromo" className="w-full" value={freeEdition.track}
              onChange={(event) => {
                const track = FREE_RACE_TRACKS.find((item) => item.track === event.target.value);
                if (track) onChangeFree(track.layouts[0].id);
              }}>
              {FREE_RACE_TRACKS.map(({ track }) => <option key={track} value={track}>{track}</option>)}
            </AnimatedSelect>
          </label>
          <label className="block text-sm font-bold text-ink">Percurso
            <AnimatedSelect aria-label="Percurso" className="w-full" value={freeEdition.courseId}
              onChange={(event) => onChangeFree(event.target.value)}>
              {freeTrack.layouts.map((layout) => <option key={layout.id} value={layout.id}>{formatLayout(layout)}</option>)}
            </AnimatedSelect>
          </label>
        </div>
        <p className="text-xs text-ink-muted" data-testid="free-course-summary">
          {freeEdition.track} · {formatLayout(freeTrack.layouts.find(({ id }) => id === freeEdition.courseId))}
          {freeEdition.turn ? ' · ' + { Left: 'Anti-horário', Right: 'Horário', Straight: 'Reta' }[freeEdition.turn] : ''}
        </p>
        <details className="rounded-control bg-subsurface border border-line p-2.5">
          <summary className="cursor-pointer text-xs font-bold text-ink">
            Condições de teste · {freeEdition.condition} / {freeEdition.weather} / {freeEdition.season}
          </summary>
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {Object.entries(FREE_RACE_CONDITIONS).map(([key, values]) => {
              const title = { condition: 'Condição do piso', weather: 'Clima', season: 'Estação' }[key];
              return <label key={key} className="block text-xs font-bold text-ink">{title}
                <AnimatedSelect aria-label={title} className="w-full" value={freeEdition[key]}
                  onChange={(event) => onChangeFree(freeEdition.courseId, { ...setup.freeConditions, [key]: event.target.value })}>
                  {values.map((value) => <option key={value} value={value}>{value}</option>)}
                </AnimatedSelect>
              </label>;
            })}
          </div>
        </details>
      </div> : <label className="block text-sm font-bold text-ink">Pista da edição
        <AnimatedSelect aria-label="Pista da edição" className="w-full" value={edition.number} onChange={(event) => onChange(Number(event.target.value))}>
          <optgroup label="Edições do Global">
            {editions.filter((item) => item.region === 'global').map((item) => <option key={item.number} value={item.number}>{formatEdition(item)}</option>)}
          </optgroup>
          <optgroup label="Referências do Japão, sem confirmação no Global">
            {editions.filter((item) => item.region === 'jp').map((item) => <option key={item.number} value={item.number}>{formatEdition(item)}</option>)}
          </optgroup>
        </AnimatedSelect>
      </label>}
    </Panel>
    <ChampionsRaceReplay key={[edition.courseId || edition.number, edition.track, edition.meters, edition.surface, edition.condition, edition.weather, edition.season, setup.revision].join(':')} edition={edition} allMasterUmas={allMasterUmas}
      seedUmas={seeds} initialStyle={style} forcedUmaId={setup.umaId} forcedStarCount={forcedStarCount}
      presetRole={setup.role} recommendedPreset={setup.preset} draftSlots={setup.draftSlots} onDraftChange={setup.onDraftChange} />
  </div>;
}
