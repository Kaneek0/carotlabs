import React from 'react';
import { BookOpen, ChevronDown, Flag, Play } from 'lucide-react';
import GuideImageGallery from './GuideImageGallery';
import { PLAY_IMAGES } from '../../data/gameGuideImages';
import { CAREER_PHASES, FIRST_CAREER, PLAY_CHAPTERS } from '../../data/howToPlayGuide';
import { Button, Panel } from '../ui';

export default function HowToPlayPanel({ onOpenScenarioGuide, onOpenSimulator, onOpenTeamTrials }) {
  return (
    <div className="space-y-4" data-testid="how-to-play-guide">
      <Panel accent="theme" className="space-y-3 p-4 sm:p-5">
        <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-turf editorial-accent">
          <BookOpen aria-hidden="true" className="h-4 w-4" /> Primeiros passos · Global
        </p>
        <h3 className="text-xl font-extrabold text-ink sm:text-2xl">Como Jogar Umamusume</h3>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-secondary">
          O jogo gira em torno da <strong className="text-ink">Carreira (Career)</strong>:
          você escolhe uma Uma, prepara a equipe de apoio e toma uma decisão por turno
          para cumprir seus objetivos. Nas corridas, você escolhe a estratégia e a Uma
          corre por conta própria. Na primeira tentativa, mire em terminar a carreira,
          não na nota final. Os cinco atributos aparecem como Speed, Stamina, Power, Guts e Wit.
        </p>
        <Button onClick={() => onOpenScenarioGuide('scenario_ura')} size="sm">
          Ver guia do URA Finale
        </Button>
      </Panel>

      <Panel className="space-y-3 p-4 sm:p-5">
        <h4 className="flex items-center gap-2 text-base font-extrabold text-ink">
          <Flag aria-hidden="true" className="editorial-icon h-4 w-4 text-turf" /> Sua primeira carreira em cinco passos
        </h4>
        <ol className="space-y-3">
          {FIRST_CAREER.map(([title, text], index) => (
            <li key={title} className="flex items-start gap-3 border-t border-line pt-3">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-turf-bg text-xs font-extrabold text-turf editorial-badge">
                {index + 1}
              </span>
              <div className="min-w-0 space-y-1">
                <h5 className="text-sm font-extrabold text-ink">{title}</h5>
                <p className="text-sm leading-relaxed text-ink-secondary">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Panel>


      <Panel className="space-y-3 p-4 sm:p-5">
        <div className="space-y-1">
          <h4 className="text-base font-extrabold text-ink">O que muda de um ano para o outro</h4>
          <p className="text-sm text-ink-secondary">Use o calendário da sua Uma como prioridade. Este é um plano de leitura, não uma sequência fixa.</p>
        </div>
        <div className="grid gap-2.5 md:grid-cols-3">
          {CAREER_PHASES.map(([phase, title, text]) => (
            <section key={phase} className="space-y-1.5 rounded-control border border-line bg-subsurface p-3">
              <p className="text-xs font-extrabold uppercase tracking-wide text-turf editorial-accent">{phase}</p>
              <h5 className="text-sm font-extrabold text-ink">{title}</h5>
              <p className="text-sm leading-relaxed text-ink-secondary">{text}</p>
            </section>
          ))}
        </div>
      </Panel>

      <GuideImageGallery title="Tour pelas telas da carreira"
        intro="Veja onde conferir metas, Legacies, treino, estratégia e custo de skills na interface do jogo."
        shots={PLAY_IMAGES} />

      <section aria-label="Entenda as mecânicas" className="space-y-2">
        <h4 className="px-1 text-base font-extrabold text-ink">Mecânicas e dúvidas comuns</h4>
        {PLAY_CHAPTERS.map(({ title, subtitle, sections, example }) => (
          <details key={title} className="group rounded-card border border-line bg-surface">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 rounded-card px-4 py-3 hover:bg-subsurface">
              <span className="min-w-0">
                <span className="block text-sm font-extrabold text-ink">{title}</span>
                <span className="block text-xs text-ink-muted">{subtitle}</span>
              </span>
              <ChevronDown aria-hidden="true" className="editorial-icon h-4 w-4 shrink-0 text-turf group-open:rotate-180" />
            </summary>
            <div className="space-y-3 border-t border-line px-4 py-3">
              {sections.map(([heading, text]) => (
                <section key={heading} className="space-y-1">
                  <h5 className="text-sm font-extrabold text-ink">{heading}</h5>
                  <p className="text-sm leading-relaxed text-ink-secondary">{text}</p>
                </section>
              ))}
              {example && (
                <div className="space-y-1 rounded-control border border-line bg-subsurface p-3">
                  <p className="text-xs font-extrabold text-turf editorial-accent">Na prática</p>
                  <p className="text-sm leading-relaxed text-ink-secondary">{example}</p>
                </div>
              )}
            </div>
          </details>
        ))}
      </section>

      <Panel className="space-y-3 p-4 sm:p-5">
        <h4 className="text-base font-extrabold text-ink">Experimente no CarotLabs</h4>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={onOpenSimulator}>Abrir Simulador</Button>
          <Button variant="secondary" size="sm" onClick={onOpenTeamTrials}>Abrir Team Trials</Button>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3 text-xs font-semibold text-ink-secondary">
          <a className="inline-flex items-center gap-1.5 underline hover:text-turf"
            href="https://www.youtube.com/watch?v=eZeEzngtT80" target="_blank" rel="noreferrer">
            <Play aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /> Cygames: cartas de suporte (EN)
          </a>
          <a className="inline-flex items-center gap-1.5 underline hover:text-turf"
            href="https://www.youtube.com/watch?v=yWU5EfuhdhQ" target="_blank" rel="noreferrer">
            <Play aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /> Cygames: reta final e skills (EN)
          </a>
        </div>
      </Panel>
    </div>
  );
}
