import AnimatedSelect from '../ui/AnimatedSelect';
import React, { useId, useState } from 'react';
import { CheckCircle2, Layers } from 'lucide-react';
import { Button, Panel } from '../ui';
import GuideImageGallery from './GuideImageGallery';
import { DECK_IMAGES } from '../../data/gameGuideImages';
import { CARD_STATS, DECK_DISTANCES, DECK_EXAMPLES, DECK_RECIPES, DECK_TYPES, DISTANCE_DECK_TIPS } from '../../data/deckBuildingPlaybook';

const SLOT_STYLE = {
  Speed: 'bg-stat-speed-bg text-stat-speed-text',
  Stamina: 'bg-stat-stamina-bg text-stat-stamina-text',
  Power: 'bg-stat-power-bg text-stat-power-text',
  Guts: 'bg-stat-guts-bg text-stat-guts-text',
  Wit: 'bg-stat-wit-bg text-stat-wit-text',
  Link: 'bg-stat-group-bg text-stat-group-text',
};

const STEPS = [
  ['Defina a corrida e o cenário', 'Comece por terreno, distância e estilo da Uma. Indique se o objetivo é concluir a carreira, preparar Team Trials ou treinar para uma prova específica. Isso muda o peso de Stamina, skills e bônus de cenário.'],
  ['Monte cinco cartas que você pode usar', 'Comece com 2–3 cartas para o atributo principal e use as outras para Stamina, Power, Wit ou uma interação do cenário. Confira os níveis reais e mantenha as cartas da referência que já cumprem o papel.'],
  ['Use o empréstimo na maior lacuna', 'Escolha uma carta que destrave o plano: o Link que você não tem, o melhor treino para o atributo que falta ou uma fonte de Recovery ou aceleração que combine com a corrida. O importante é o papel, não só a raridade.'],
];

const CHECKLIST = [
  'Há cinco cartas próprias e uma convidada, sem repetir personagens de suporte nem usar uma carta da Uma treinada.',
  'Os atributos que o deck não cobre têm outra solução: treino secundário, Sparks ou uma mudança de composição.',
  'As skills pretendidas têm uma fonte e podem ativar no terreno, na distância e no estilo escolhidos.',
  'A carta emprestada entrega algo que as suas não entregam no nível disponível.',
];

export default function DeckBuildingGuidePanel({ onOpenSimulator, onOpenScenarioGuide }) {
  const filterId = useId();
  const [scenarioId, setScenarioId] = useState('scenario_grandmasters');
  const [distance, setDistance] = useState('Mile');
  const recipe = DECK_RECIPES.find(({ id }) => id === scenarioId);
  const slots = recipe.counts[DECK_DISTANCES.indexOf(distance)].flatMap((count, index) =>
    Array.from({ length: count }, () => DECK_TYPES[index])
  );

  return (
    <div className="space-y-4" data-testid="deck-building-guide">
      <Panel accent="theme" className="space-y-4 p-4 sm:p-5">
        <div className="space-y-1.5">
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-turf editorial-accent">
            <Layers aria-hidden="true" className="h-4 w-4" /> Estratégia · Global
          </p>
          <h3 className="text-xl font-extrabold text-ink sm:text-2xl">Como Montar Decks</h3>
          <p className="max-w-3xl text-sm leading-relaxed text-ink-secondary">
            Um deck não é uma lista de seis SSR. Ele precisa fazer a sua Uma chegar preparada à prova
            com as cartas que você de fato tem. Monte primeiro por função e use o meta como referência.
          </p>
        </div>
        <ol className="grid gap-2.5 md:grid-cols-3">
          {STEPS.map(([title, description], index) => (
            <li key={title} className="space-y-1.5 rounded-control border border-line bg-subsurface p-3">
              <h4 className="text-sm font-extrabold text-ink">
                <span className="mr-1.5 text-turf editorial-accent">{index + 1}.</span>{title}
              </h4>
              <p className="text-sm leading-relaxed text-ink-secondary">{description}</p>
            </li>
          ))}
        </ol>
      </Panel>

      <GuideImageGallery title="O deck em três telas"
        intro="Identifique a carta emprestada, leia os vínculos e reconheça o aviso de Hint dentro do jogo."
        shots={DECK_IMAGES} />

      <Panel accent="sky" className="space-y-4 p-4 sm:p-5">
        <div className="space-y-1">
          <h4 className="text-base font-extrabold text-ink">Composição inicial por cenário e distância</h4>
          <p className="text-sm text-ink-secondary">
            Escolha o contexto para ver um exemplo de seis vagas. Os tipos não fixam a ordem das cartas nem qual delas você deve emprestar.
          </p>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="space-y-1 text-xs font-bold text-ink-secondary">
            <label className="block" htmlFor={filterId + '-scenario'}>Cenário</label>
            <AnimatedSelect id={filterId + '-scenario'} value={scenarioId} onChange={(event) => setScenarioId(event.target.value)}
              className="min-h-[40px] w-full rounded-control border border-line-strong bg-subsurface px-2.5 text-sm text-ink">
              {DECK_RECIPES.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </AnimatedSelect>
          </div>
          <div className="space-y-1 text-xs font-bold text-ink-secondary">
            <label className="block" htmlFor={filterId + '-distance'}>Distância</label>
            <AnimatedSelect id={filterId + '-distance'} value={distance} onChange={(event) => setDistance(event.target.value)}
              className="min-h-[40px] w-full rounded-control border border-line-strong bg-subsurface px-2.5 text-sm text-ink">
              {DECK_DISTANCES.map((name) => <option key={name} value={name}>{name}</option>)}
            </AnimatedSelect>
          </div>
        </div>
        <div className="space-y-3" aria-live="polite">
          <ol aria-label="Seis vagas do deck de exemplo" className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {slots.map((type, index) => (
              <li key={index} className={`theme-deck-slot min-w-0 rounded-control border border-line px-1.5 py-2 text-center ${SLOT_STYLE[type]}`}>
                <span className="block text-2xs">Vaga {index + 1}</span>
                <span className="block text-xs font-extrabold">{type === 'Link' ? 'Apoio' : type}</span>
              </li>
            ))}
          </ol>
          {recipe.link && <p className="text-xs font-bold text-stat-group-text">Apoio de cenário no exemplo: {recipe.link}.</p>}
          <p className="text-sm leading-relaxed text-ink-secondary">{DISTANCE_DECK_TIPS[distance]}</p>
          <p className="rounded-control border border-line bg-subsurface p-3 text-sm leading-relaxed text-ink-secondary">{recipe.note}</p>
        </div>
        {onOpenScenarioGuide && (
          <Button variant="secondary" size="sm" onClick={() => onOpenScenarioGuide(scenarioId)}>Ver guia deste cenário</Button>
        )}
      </Panel>

      <Panel className="space-y-3 p-4 sm:p-5">
        <h4 className="text-base font-extrabold text-ink">O que comparar na ficha de uma carta</h4>
        <dl className="grid gap-2.5 sm:grid-cols-2">
          {CARD_STATS.map(([name, description]) => (
            <div key={name} className="space-y-1 rounded-control border border-line bg-subsurface p-3">
              <dt className="text-sm font-extrabold text-gold-text editorial-accent">{name}</dt>
              <dd className="text-sm leading-relaxed text-ink-secondary">{description}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel className="space-y-3 p-4 sm:p-5">
        <h4 className="text-base font-extrabold text-ink">Exemplos de troca na prática</h4>
        <div className="grid gap-2.5 lg:grid-cols-3">
          {DECK_EXAMPLES.map(({ title, text }) => (
            <section key={title} className="space-y-1.5 rounded-control border border-line bg-subsurface p-3">
              <h5 className="text-sm font-extrabold text-ink">{title}</h5>
              <p className="text-sm leading-relaxed text-ink-secondary">{text}</p>
            </section>
          ))}
        </div>
      </Panel>

      <Panel className="space-y-3 p-4 sm:p-5">
        <h4 className="text-base font-extrabold text-ink">Antes de confirmar o deck</h4>
        <ul className="space-y-2 text-sm text-ink-secondary">
          {CHECKLIST.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-turf editorial-icon" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        {onOpenSimulator && <Button size="sm" onClick={onOpenSimulator}>Testar no Simulador</Button>}
        <p className="text-xs text-ink-muted">
          Referência: <a className="underline" href="https://www.youtube.com/watch?v=eZeEzngtT80"
            target="_blank" rel="noreferrer">tutorial oficial de cartas de suporte (Cygames)</a>.
        </p>
      </Panel>
    </div>
  );
}
