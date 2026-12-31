import React, { useMemo, useState } from 'react';
import { UmaAvatar } from '../GameVisuals';
import { Panel } from '../ui';
import { getUmaCharacterKey } from '../../engine/cardScoring';
import { getObservedTeamTrialsLineup } from '../../engine/teamTrialsObserved';
import bundledSnapshot from '../../data/team_trials_global_usage.json';

function UmaRow({ master, starLevel, children }) {
  return (
    <li className="rounded-control border border-line bg-surface p-2 text-xs min-w-0">
      <div className="flex gap-1.5 items-center min-w-0">
        <UmaAvatar master={master} size="xs" starLevel={starLevel} />
        <div className="min-w-0">
          <div className="font-extrabold text-ink break-words">{master.name}</div>
          {master.title && <div className="text-2xs text-ink-secondary break-words">{master.title}</div>}
        </div>
      </div>
      <div className="mt-1 flex flex-wrap gap-x-2 text-2xs text-ink-secondary">{children}</div>
    </li>
  );
}

export default function ArenaObservedLineup({ repo, sections, arenaTeam, ownedUmas, styleLabelMap }) {
  const snapshot = repo.getDataSnapshot?.('teamTrialsGlobalUsage', bundledSnapshot) || bundledSnapshot;
  const [key, setKey] = useState(sections[0].key);
  const model = useMemo(() => getObservedTeamTrialsLineup(repo, snapshot), [repo, snapshot]);
  const ownedIds = new Set(ownedUmas.map((u) => u.umaId));
  const ownedCharacters = new Set(ownedUmas.map((u) => getUmaCharacterKey(repo.getUma(u.umaId))));
  const reference = model.lineup[key] || [];
  const mySlots = arenaTeam?.divisions?.[key] || [];
  const myIds = new Set(mySlots.map((slot) => slot.umaInstance.umaId));
  const matches = reference.filter((choice) => myIds.has(choice.umaId)).length;
  const observed = model.observedByDivision[key];
  const term = snapshot.term.split('-').reverse().join('/');
  const start = (snapshot.termStart || snapshot.term).split('-').reverse().join('/');

  return (
    <Panel className="p-3 sm:p-5 space-y-3" data-testid="arena-observed-lineup">
      <div>
        <h3 className="text-base font-extrabold text-ink">Umas: Meta Global × Seu time</h3>
        <p className="text-xs text-ink-secondary">
          {start} a {term} · {snapshot.teams} equipes-semana do Top 100 oficial ({snapshot.weeks?.length || 1} semanas).
          {' '}<a className="underline" href={snapshot.sourceUrl} target="_blank" rel="noreferrer">Data: umas.gg</a>
        </p>
        <p className="text-xs text-ink-secondary">
          A referência reúne as aparições por versão, com até três Umas por divisão e sem repetir personagens. O mesmo treinador pode reaparecer em semanas diferentes; frequência não é taxa de vitória.
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Divisão da comparação de Umas">
        {sections.map((section) => (
          <button key={section.key} type="button" aria-pressed={key === section.key}
            className={`rounded-control border px-2.5 py-1.5 min-h-[40px] text-xs font-bold ${key === section.key
              ? 'border-turf bg-turf-bg text-turf'
              : 'border-line bg-subsurface text-ink-secondary'}`}
            onClick={() => setKey(section.key)}>
            {section.distance === 'Mile' && section.surface === 'Dirt' ? 'Dirt' : section.distance}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        <div className="min-w-0 space-y-1.5">
          <h4 className="text-xs font-black text-gold-text theme-warning-copy">Meta observado</h4>
          <ul className="space-y-1.5" aria-label="Escalação meta">
            {reference.map((uma) => (
              <UmaRow key={uma.umaId} master={uma.master}>
                <span>{uma.teams}/{snapshot.teams} equipes-semana</span>
                {uma.style && <span>Estilo mais usado: {uma.style}</span>}
                <span className={ownedIds.has(uma.umaId) ? 'font-bold editorial-accent' : ''}>
                  {ownedIds.has(uma.umaId) ? 'No inventário'
                    : ownedCharacters.has(uma.identity) ? 'Você tem outra versão' : 'Fora do inventário'}
                </span>
              </UmaRow>
            ))}
          </ul>
          {reference.length === 0 && <p className="text-xs text-ink-secondary">Sem dados desta divisão.</p>}
        </div>
        <div className="min-w-0 space-y-1.5">
          <h4 className="text-xs font-black text-turf editorial-accent">Seu time recomendado</h4>
          {arenaTeam && (
            <p className="text-2xs text-ink-secondary">
              {mySlots.length}/3 posições preenchidas · {matches}/{reference.length} versões em comum
            </p>
          )}
          <ul className="space-y-1.5" aria-label="Escalação do inventário">
            {mySlots.map((slot) => {
              const { umaId, starUnlock } = slot.umaInstance;
              const master = repo.getUma(umaId);
              if (!master) return null;
              const usage = observed?.get(umaId);
              return (
                <UmaRow key={umaId} master={master} starLevel={starUnlock}>
                  <span>{styleLabelMap[slot.assignedStyle] || slot.assignedStyle}</span>
                  <span>{usage ? `${usage.teams}/${snapshot.teams} equipes-semana` : 'Sem presença registrada na amostra'}</span>
                  {reference.some((candidate) => candidate.umaId === umaId) &&
                    <span className="font-bold editorial-accent">Mesma versão do meta</span>}
                </UmaRow>
              );
            })}
          </ul>
          {mySlots.length === 0 && (
            <p className="text-xs text-ink-secondary">
              {arenaTeam ? 'Nenhuma Uma do inventário foi escalada nesta divisão.'
                : 'Clique em Otimizar Time para comparar com seu inventário.'}
            </p>
          )}
        </div>
      </div>
    </Panel>
  );
}
