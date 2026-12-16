import React, { useState } from 'react';
import { Calendar, Layers, Trophy } from 'lucide-react';
import SectionDrawer from './SectionDrawer';
import { Panel } from './ui';

export function GuideScreenshot({ shot }) {
  const [unavailable, setUnavailable] = useState(false);
  return (
    <figure className="min-w-0 overflow-hidden rounded-control border border-line bg-surface">
      <a href={shot.url} target="_blank" rel="noreferrer"
        aria-label={'Abrir imagem original: ' + shot.alt}
        className="flex min-h-24 items-center justify-center bg-subsurface p-2">
        {unavailable ? <span className="px-2 py-3 text-xs text-ink-secondary">Imagem indisponível aqui. Abrir na fonte.</span>
          : <img src={shot.url} alt={shot.alt} onError={() => setUnavailable(true)}
              loading="lazy" referrerPolicy="no-referrer" className="max-h-72 w-full object-contain" />}
      </a>
      <figcaption className="p-2.5 text-xs leading-relaxed text-ink-secondary">{shot.note}</figcaption>
    </figure>
  );
}

function GuideList({ items, ordered = false }) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <List className={(ordered ? 'list-decimal' : 'list-disc') + ' pl-5 space-y-1.5 text-sm leading-relaxed text-ink-secondary'}>
      {items.map((item) => <li key={item}>{item}</li>)}
    </List>
  );
}

export default function ScenarioCareerGuide({ guide }) {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const phase = guide.timeline[phaseIndex];
  return (
    <div className="space-y-4" data-testid="scenario-career-guide">
      <Panel variant="subpanel" className="p-3.5 sm:p-5 space-y-3">
        <h4 className="flex items-center gap-2 text-base font-extrabold text-ink">
          <Calendar className="w-4 h-4 text-turf" aria-hidden="true" /> Roteiro da carreira
        </h4>
        <p className="text-xs font-semibold leading-relaxed text-turf">{guide.loop}</p>
        <div role="group" aria-label="Etapa da carreira" className="flex flex-wrap gap-1.5 border-b border-line pb-3">
          {guide.timeline.map((entry, index) => (
            <button key={entry.phase} type="button" aria-pressed={phaseIndex === index}
              onClick={() => setPhaseIndex(index)}
              className={'min-h-[40px] rounded-control border px-3 text-xs font-bold ' + (phaseIndex === index
                ? 'bg-turf-bg border-turf text-turf'
                : 'bg-surface border-line text-ink-secondary hover:border-turf')}>
              {entry.phase}
            </button>
          ))}
        </div>
        <div className="space-y-2" aria-live="polite" data-testid="scenario-phase-plan">
          <h5 className="text-sm font-extrabold text-ink">{phase.goal}</h5>
          <GuideList items={phase.details} ordered />
        </div>
      </Panel>

      <SectionDrawer title="Mecânicas e decisões" defaultOpen={true}
        subtitle="Como funciona, o que fazer no turno e quais armadilhas evitar"
        icon={<Layers className="w-4 h-4 text-turf" aria-hidden="true" />}>
        <div className="space-y-4">
          {guide.mechanics.map((mech) => (
            <section key={mech.title} className="space-y-1.5">
              <h5 className="text-sm font-extrabold text-ink">{mech.title}</h5>
              <GuideList items={mech.bullets} />
            </section>
          ))}
          <div className="rounded-control border border-turf/40 bg-turf-bg p-3 space-y-1">
            <h5 className="text-sm font-extrabold text-turf">Exemplo de decisão</h5>
            <p className="text-sm leading-relaxed text-ink-secondary">{guide.example}</p>
          </div>
          <section className="space-y-1.5">
            <h5 className="text-sm font-extrabold text-ink">Erros comuns</h5>
            <GuideList items={guide.commonMistakes} />
          </section>
        </div>
      </SectionDrawer>

      <Panel variant="subpanel" className="p-3.5 sm:p-5 space-y-3">
        <h4 className="text-base font-extrabold text-ink">Telas do jogo</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {guide.images.map((shot) => <GuideScreenshot key={shot.url} shot={shot} />)}
        </div>
        <p className="text-xs text-ink-secondary">
          Capturas do jogo © Cygames, via GameTora. Algumas telas são da versão japonesa; as legendas indicam o que procurar no Global.
        </p>
      </Panel>

      <SectionDrawer title="Deck, skills e recompensas"
        subtitle="Pontos de partida para montar a build; não são receitas obrigatórias"
        icon={<Trophy className="w-4 h-4 text-turf" aria-hidden="true" />}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="space-y-2.5">
            <h5 className="text-sm font-extrabold text-ink">Deck por distância</h5>
            {guide.deckAdvice.map((deck) => (
              <div key={deck.label} className="border-b border-line pb-2 space-y-1">
                <p className="text-xs font-bold text-turf">{deck.label} · {deck.ratio}</p>
                <p className="text-sm leading-relaxed text-ink-secondary">{deck.note}</p>
              </div>
            ))}
          </section>
          <section className="space-y-2.5">
            <h5 className="text-sm font-extrabold text-ink">O que dá para desbloquear</h5>
            {guide.exclusiveSkills.map((reward) => (
              <div key={reward.name} className="border-b border-line pb-2 space-y-1">
                <p className="text-xs font-bold text-ink">{reward.name}{reward.type === 'gold' ? ' · Gold Skill' : ''}</p>
                <p className="text-xs text-ink-secondary">{reward.desc} {reward.condition}</p>
              </div>
            ))}
          </section>
        </div>
      </SectionDrawer>

      <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-secondary">
        <span>Fontes · Global · revisado em 15/12/2026:</span>
        {guide.sources.map((entry) => (
          <a key={entry.url} href={entry.url} target="_blank" rel="noreferrer" className="underline">{entry.label}</a>
        ))}
      </p>
    </div>
  );
}
