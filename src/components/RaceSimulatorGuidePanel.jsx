import AnimatedSelect from './ui/AnimatedSelect';
import React from 'react';
import { ArrowLeft, Flag } from 'lucide-react';
import ChampionsRaceReplay from './ChampionsRaceReplay';
import { Button, Panel } from './ui';
import { CM_PLANS } from '../data/championsMeetingEditions';
import { getRaceLabEdition, RACE_LAB_EDITIONS } from '../engine/raceLabFlow';

const formatEdition = (edition) => 'CM ' + edition.number + ' · ' + edition.name + ' · ' + edition.track + ' ' + edition.meters + ' m';

export default function RaceSimulatorGuidePanel({ setup, allMasterUmas = [], ownedUmas = [], onChange, onBack }) {
  const edition = getRaceLabEdition(setup.editionNumber);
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
        <p className="text-xs">A Uma entra na posição A. Os atributos são referências de treino, não os stats de uma Veterana. Ajuste-os para testar sua build real.</p>
      </div>}
      <label className="block text-sm font-bold text-ink">Pista da edição
        <AnimatedSelect aria-label="Pista da edição" className="w-full" value={edition.number} onChange={(event) => onChange(Number(event.target.value))}>
          <optgroup label="Edições do Global">
            {RACE_LAB_EDITIONS.filter((item) => item.region === 'global').map((item) => <option key={item.number} value={item.number}>{formatEdition(item)}</option>)}
          </optgroup>
          <optgroup label="Referências do Japão, sem confirmação no Global">
            {RACE_LAB_EDITIONS.filter((item) => item.region === 'jp').map((item) => <option key={item.number} value={item.number}>{formatEdition(item)}</option>)}
          </optgroup>
        </AnimatedSelect>
      </label>
    </Panel>
    <ChampionsRaceReplay key={edition.number + ':' + setup.revision} edition={edition} allMasterUmas={allMasterUmas}
      seedUmas={seeds} initialStyle={style} forcedUmaId={setup.umaId} forcedStarCount={forcedStarCount}
      presetRole={setup.role} draftSlots={setup.draftSlots} onDraftChange={setup.onDraftChange} />
  </div>;
}
