import React, { useState } from 'react';
import { Calendar, Layers, Trophy } from 'lucide-react';
import SectionDrawer from './SectionDrawer';
import ScenarioCatalog, { ShopBestBuys, SongBestBuys } from './ScenarioCatalog';
import GameSkillIcon from './visuals/GameSkillIcon';
import { findSkillIconId } from '../engine/skills/skillIconCatalog';
import { Panel } from './ui';
import { SCENARIO_FIELD_MEDIA } from '../data/scenarioFieldGuides';
import { grandmastersFragmentPath, grandmastersGoddessPath } from '../data/scenarioGuidesData';

export function GuideScreenshot({ shot }) {
  const [unavailable, setUnavailable] = useState(false);
  return (
    <figure className="min-w-0 overflow-hidden rounded-control border border-line bg-surface">
      <a href={shot.url || (shot.localPath && import.meta.env.BASE_URL + shot.localPath)} target="_blank" rel="noreferrer"
        aria-label={'Abrir imagem original: ' + shot.alt}
        className="flex min-h-24 items-center justify-center bg-subsurface p-2">
        {unavailable ? <span className="px-2 py-3 text-xs text-ink-secondary">Imagem indisponível aqui. Abrir na fonte.</span>
          : <img src={shot.localPath ? import.meta.env.BASE_URL + shot.localPath : shot.url} alt={shot.alt} onError={() => setUnavailable(true)}
              loading="lazy" referrerPolicy="no-referrer" className={shot.compact ? "max-h-32 max-w-44 object-contain" : "max-h-72 w-full object-contain"} />}
      </a>
      <figcaption className="p-2.5 text-xs leading-relaxed text-ink-secondary">
          {shot.note}
          {shot.edition && <span className="block font-bold">{shot.edition}</span>}
        </figcaption>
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

const GODDESS_DOT = {
  red: 'fragment-dot-darley',
  blue: 'fragment-dot-godolphin',
  yellow: 'fragment-dot-byerley',
};

function FragmentGuide({ guide }) {
  return (
    <section className="space-y-2.5 rounded-control border border-line bg-surface p-3" data-testid="grandmasters-fragment-guide">
      <h5 className="text-sm font-extrabold editorial-accent">{guide.title}</h5>
      <p className="text-sm leading-relaxed text-ink-secondary">{guide.intro}</p>
      <table aria-label="Tipos de fragmento por cor" className="w-full table-fixed text-center">
        <thead>
          <tr className="border-b border-line text-2xs text-ink-secondary">
            <th scope="col" className="w-2/5 py-2 text-left">Tipo</th>
            {guide.colors.map(([color, , key]) => (
              <th key={key} scope="col" className="py-2">{color}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {guide.types.map(([label, kind, note]) => (
            <tr key={kind}>
              <th scope="row" className="py-1.5 text-left">
                <strong className="block text-xs text-ink">{label}</strong>
                <span className="hidden text-2xs font-normal text-ink-secondary sm:block">{note}</span>
              </th>
              {guide.colors.map(([color, , key]) => (
                <td key={key} className="py-1.5">
                  <img className="mx-auto size-9 object-contain sm:size-11" width="96" height="96"
                    src={import.meta.env.BASE_URL + grandmastersFragmentPath(key, kind)}
                    alt={`${label} · ${color}`} loading="lazy" decoding="async" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul aria-label="Cores das três deusas" className="flex flex-wrap gap-1.5">
        {guide.colors.map(([color, goddess, key]) => (
          <li key={key} className="inline-flex items-center gap-1.5 rounded-chip border border-line bg-subsurface px-2 py-1 text-xs font-bold text-ink-secondary">
            <span className={`size-2 shrink-0 rounded-pill ${GODDESS_DOT[key]}`} aria-hidden="true" />
            {color}: {goddess}
          </li>
        ))}
      </ul>
      <p className="text-xs leading-relaxed text-ink-secondary">{guide.example}</p>
      <a href={guide.source} target="_blank" rel="noreferrer" className="text-xs underline editorial-accent">Sobre o cenário na Cygames (JP)</a>
    </section>
  );
}

function GoddessGuide({ guide }) {
  return (
    <div data-testid="grandmasters-goddess-guide" className="space-y-2">
      <div className="grid gap-2 lg:grid-cols-3">
        {guide.goddesses.map(({ name, color, key, icon, portrait, effect, when }) => (
          <article key={key} className="min-w-0 rounded-control border border-line bg-surface p-3">
            <div className="flex items-center gap-2">
              <img src={import.meta.env.BASE_URL + grandmastersGoddessPath(icon)} alt=""
                width="64" height="64" className="size-9 shrink-0 object-contain" loading="lazy" decoding="async" />
              <div className="min-w-0">
                <h6 className="text-sm font-extrabold text-ink">{name}</h6>
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-secondary">
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-pill ${GODDESS_DOT[key]}`} />
                  Sabedoria {color.toLowerCase()}
                </p>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <img src={import.meta.env.BASE_URL + grandmastersGoddessPath(portrait)} alt={`Arte de ${name}`}
                width="511" height="900" className="h-36 w-20 shrink-0 object-contain sm:h-40 sm:w-24"
                loading="lazy" decoding="async" />
              <div className="min-w-0 space-y-2 text-xs leading-relaxed text-ink-secondary">
                <p>{effect}</p>
                <p><strong className="text-ink">Quando usar:</strong> {when}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function VisualFocus({ shot }) {
  return (
    <Panel as="section" variant="subpanel" className="min-w-0 p-3.5 sm:p-5 space-y-3" data-testid="scenario-visual-focus">
      <div className="space-y-1">
        <p className="text-2xs font-black uppercase tracking-wider editorial-accent">Mecânica em destaque</p>
        <h4 className="text-base font-extrabold text-ink">{shot.title}</h4>
      </div>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <GuideScreenshot shot={shot} />
        <dl className="grid gap-2 text-sm leading-relaxed text-ink-secondary">
          {[['Onde olhar', shot.look], ['Como decidir', shot.decision], ['Evite este erro', shot.avoid]].map(([label, note]) => (
            <div key={label} className="min-w-0 rounded-control border border-line bg-surface p-2.5">
              <dt className="text-xs font-extrabold editorial-accent">{label}</dt>
              <dd>{note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  );
}

function SpecialRaces({ races }) {
  return (
    <SectionDrawer title={races.title} subtitle="Reconheça as provas e planeje o turno certo"
      icon={<Trophy className="editorial-icon size-4" aria-hidden="true" />}>
      <div data-testid="scenario-special-races" className="space-y-3">
        <p className="text-sm text-ink-secondary">{races.intro}</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {races.pictures.map((shot) => <GuideScreenshot key={shot.localPath} shot={shot} />)}
        </div>
        <ol className="grid gap-2 sm:grid-cols-2">
          {races.stages.map(([stage, note]) => (
            <li key={stage} className="min-w-0 rounded-control border border-line bg-surface p-2.5">
              <p className="text-xs font-extrabold editorial-accent">{stage}</p>
              <p className="text-xs leading-relaxed text-ink-secondary">{note}</p>
            </li>
          ))}
        </ol>
      </div>
    </SectionDrawer>
  );
}

function RewardVisual({ reward }) {
  const known = (reward.skillNames || [reward.name]).map((name) => ({ name, iconId: findSkillIconId(name) }))
    .filter(({ iconId }) => iconId);
  return (
    <div className="space-y-1.5 border-b border-line pb-2">
      <div className="flex items-center gap-2">
        {known.length === 1 && <GameSkillIcon iconId={known[0].iconId} className="size-7" />}
        <p className="text-xs font-bold text-ink">{reward.name}{reward.type === 'gold' ? ' · Gold Skill' : ''}</p>
      </div>
      {known.length > 1 && (
        <ul aria-label={`Variantes de ${reward.name}`} className="flex flex-wrap gap-1.5">
          {known.map(({ name, iconId }) => (
            <li key={name} className="inline-flex min-w-0 items-center gap-1.5 rounded-chip border border-line bg-surface px-1.5 py-1 text-2xs text-ink-secondary">
              <GameSkillIcon iconId={iconId} className="size-5" />
              <span>{name}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs leading-relaxed text-ink-secondary">{reward.desc} {reward.condition}</p>
    </div>
  );
}

function SparkVisual({ spark }) {
  return (
    <section data-testid="scenario-spark" className="min-w-0 space-y-2 rounded-control border border-line bg-surface p-2.5">
      <div className="space-y-1">
        <p className="text-2xs font-black uppercase editorial-accent">Spark de cenário</p>
        <h6 className="text-sm font-extrabold text-ink">{spark.name}</h6>
        <p className="text-xs text-ink-secondary">
          Se ativar na herança, pode aumentar <strong className="text-ink">{spark.stats.join(' e ')}</strong>.
          Obter o Spark e ativá-lo numa carreira futura não é garantido.
        </p>
      </div>
      <GuideScreenshot shot={spark.image} />
    </section>
  );
}

function ScenarioSummary({ fieldGuide }) {
  return (
    <Panel as="section" variant="subpanel" className="space-y-2.5 p-3.5 sm:p-5" data-testid="scenario-field-summary">
      <h4 className="text-base font-extrabold text-ink">O cenário em 30 segundos</h4>
      <dl className="grid gap-2 sm:grid-cols-3">
        {[['Escolha se quer', fieldGuide.pick], ['Prioridade no turno', fieldGuide.priority], ['Como termina', fieldGuide.finish]].map(([label, note]) => (
          <div key={label} className="min-w-0 rounded-control border border-line bg-surface p-2.5">
            <dt className="text-xs font-extrabold editorial-accent">{label}</dt>
            <dd className="mt-0.5 text-sm leading-relaxed text-ink-secondary">{note}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function ScenarioChapterMedia({ guide, chapterIndex }) {
  const entries = SCENARIO_FIELD_MEDIA[guide.id]?.[chapterIndex];
  if (!entries?.length) return null;
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {entries.map((entry) => {
        const shot = { ...guide.images[entry.index], ...entry };
        return <GuideScreenshot key={shot.localPath} shot={shot} />;
      })}
    </div>
  );
}

function ScenarioMechanicChapters({ guide }) {
  return (
    <div className="space-y-4" data-testid="scenario-mechanic-chapters">
      {guide.fieldGuide.chapters.map((chapter, index) => (
        <section key={chapter.title} className="min-w-0 space-y-3 rounded-control border border-line bg-subsurface p-3 sm:p-4">
          <h5 className="text-sm font-extrabold text-ink">{index + 1}. {chapter.title}</h5>
          <GuideList items={guide.mechanics[index].bullets} />
          <p className="rounded-control border border-line bg-surface p-2.5 text-sm leading-relaxed text-ink-secondary">
            <strong className="editorial-accent">Na prática: </strong>{chapter.check}
          </p>
          {chapter.focus && <VisualFocus shot={guide.visualFocus} />}
          {chapter.decisions.map((id) => {
            const shot = guide.illustratedDecisions[id];
            return (
              <article key={shot.localPath} className="grid min-w-0 items-start gap-3 lg:grid-cols-2">
                <GuideScreenshot shot={shot} />
                <div className="space-y-1.5">
                  <h6 className="text-xs font-extrabold text-ink">{shot.title}</h6>
                  <dl className="space-y-1.5 text-sm leading-relaxed text-ink-secondary">
                    {[['Onde olhar', shot.look], ['O que fazer', shot.action], ['Antes de confirmar', shot.tip]].map(([label, value]) => (
                      <div key={label}><dt className="text-xs font-bold editorial-accent">{label}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                </div>
              </article>
            );
          })}
          <ScenarioChapterMedia guide={guide} chapterIndex={index} />
          {index === 1 && guide.id === 'scenario_mnt' && <ShopBestBuys />}
          {index === 1 && guide.id === 'scenario_grand_live' && <SongBestBuys />}
          {index === 1 && ['scenario_mnt', 'scenario_grand_live'].includes(guide.id) && <ScenarioCatalog key={guide.id} id={guide.id} />}
        </section>
      ))}
    </div>
  );
}

export default function ScenarioCareerGuide({ guide }) {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const phase = guide.timeline[phaseIndex];
  return (
    <div className="space-y-4" data-testid="scenario-career-guide">
      {guide.fieldGuide ? <ScenarioSummary fieldGuide={guide.fieldGuide} /> : guide.visualFocus && <VisualFocus shot={guide.visualFocus} />}
      <Panel variant="subpanel" className="p-3.5 sm:p-5 space-y-3">
        <h4 className="flex items-center gap-2 text-base font-extrabold text-ink">
          <Calendar className="editorial-icon w-4 h-4 text-turf" aria-hidden="true" /> Roteiro da carreira
        </h4>
        <p className="text-xs font-semibold leading-relaxed text-turf editorial-description">{guide.loop}</p>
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

      {!guide.fieldGuide && <SectionDrawer title="Decisões ilustradas" defaultOpen={true}
        subtitle="Leia a tela do jogo e leve a decisão para a sua carreira"
        icon={<Layers className="editorial-icon w-4 h-4 text-turf" aria-hidden="true" />}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3" data-testid="scenario-illustrated-decisions">
          {guide.illustratedDecisions.map((shot) => (
            <article key={shot.title} className="min-w-0 space-y-3 rounded-control border border-line bg-subsurface p-3.5">
              <h5 className="text-sm font-extrabold text-ink">{shot.title}</h5>
              <GuideScreenshot shot={shot} />
              <dl className="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
                {[["Onde olhar", shot.look], ["O que fazer", shot.action], ["Antes de confirmar", shot.tip]].map(([label, note]) => (
                  <div key={label}>
                    <dt className="text-xs font-bold text-ink">{label}</dt>
                    <dd>{note}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      </SectionDrawer>}

      <SectionDrawer title="Mecânicas e decisões" defaultOpen={true}
        subtitle="Como funciona, o que fazer no turno e quais armadilhas evitar"
        icon={<Layers className="editorial-icon w-4 h-4 text-turf" aria-hidden="true" />}>
        <div className="space-y-4">
          {guide.fragmentGuide && <FragmentGuide guide={guide.fragmentGuide} />}
          {guide.fieldGuide ? <ScenarioMechanicChapters guide={guide} /> : guide.mechanics.map((mech) => (
            <section key={mech.title} className="space-y-1.5">
              <h5 className="text-sm font-extrabold text-ink">{mech.title}</h5>
              {mech.goddesses ? <GoddessGuide guide={mech} /> : <GuideList items={mech.bullets} />}
            </section>
          ))}
          <div className="rounded-control border border-turf/40 bg-turf-bg p-3 space-y-1 editorial-callout">
            <h5 className="text-sm font-extrabold text-turf editorial-accent">Exemplo de decisão</h5>
            <p className="text-sm leading-relaxed text-ink-secondary">{guide.example}</p>
          </div>
          <section className="space-y-1.5">
            <h5 className="text-sm font-extrabold text-ink">Erros comuns</h5>
            <GuideList items={guide.commonMistakes} />
          </section>
        </div>
      </SectionDrawer>

      {guide.specialRaces && <SpecialRaces races={guide.specialRaces} />}

      {!guide.fieldGuide && <SectionDrawer title="Mais telas do jogo" subtitle="Capturas complementares para consultar durante a carreira">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {guide.images.map((shot) => <GuideScreenshot key={shot.url} shot={shot} />)}
        </div>
      </SectionDrawer>}

      <SectionDrawer title="Deck, skills e recompensas"
        subtitle="Pontos de partida para montar a build; não são receitas obrigatórias"
        icon={<Trophy className="editorial-icon w-4 h-4 text-turf" aria-hidden="true" />}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="space-y-2.5">
            <h5 className="text-sm font-extrabold text-ink">Deck por distância</h5>
            {guide.deckAdvice.map((deck) => (
              <div key={deck.label} className="border-b border-line pb-2 space-y-1">
                <p className="text-xs font-bold text-turf editorial-accent">{deck.label} · {deck.ratio}</p>
                <p className="text-sm leading-relaxed text-ink-secondary">{deck.note}</p>
              </div>
            ))}
          </section>
          <section className="space-y-2.5">
            <h5 className="text-sm font-extrabold text-ink">O que dá para desbloquear</h5>
            {guide.exclusiveSkills.map((reward) => <RewardVisual key={reward.name} reward={reward} />)}
            {guide.scenarioSpark && <SparkVisual spark={guide.scenarioSpark} />}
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
