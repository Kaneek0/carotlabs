import React from 'react';
import { ArrowUpRight, Flag, Trophy } from 'lucide-react';
import { Button, Panel } from '../ui';
import GuideImageGallery from './GuideImageGallery';
import { CM_INTRO, CM_SECTIONS, CM_IMAGES, CM_SOURCES } from '../../data/championsMeetingGuide';

export default function ChampionsMeetingPanel({ onOpenSimulator, onOpenCmEditions }) {
  return (
    <div className="space-y-4 min-w-0">
      <Panel className="space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--theme-accent)]">
          <Trophy aria-hidden="true" className="h-4 w-4" /> PvP · Global
        </div>
        <h3 className="text-xl font-extrabold text-ink sm:text-2xl">Champions Meeting</h3>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-secondary">{CM_INTRO}</p>
        <p className="text-xs text-ink-muted">Este guia explica o formato. Pista, datas e limites: confira a edição no jogo.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={onOpenSimulator}><Flag aria-hidden="true" className="mr-1 h-4 w-4" /> Abrir Simulador</Button>
          {onOpenCmEditions && <Button size="sm" variant="tertiary" onClick={onOpenCmEditions}>Ver calendário e edições</Button>}
          <a href="./guias/champions-meeting/" className="inline-flex items-center gap-1 text-xs font-bold text-[var(--theme-accent)] underline underline-offset-4">
            Abrir guia em página própria <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </div>
      </Panel>
      <div className="grid gap-3 lg:grid-cols-2">
        {CM_SECTIONS.map(({ title, entries }) => (
          <Panel key={title} className="min-w-0 space-y-3 p-4">
            <h4 className="text-base font-extrabold text-ink">{title}</h4>
            <dl className="space-y-3">
              {entries.map(([label, note]) => (
                <div key={label} className="space-y-1">
                  <dt className="text-sm font-bold text-[var(--theme-accent)]">{label}</dt>
                  <dd className="text-sm leading-relaxed text-ink-secondary">{note}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        ))}
      </div>
      <GuideImageGallery title="Onde conferir estratégia e skills" intro="Capturas da Career como referência, não da tela de inscrição de Champions Meeting." shots={CM_IMAGES} />
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted">
        <span>Fontes:</span>
        {CM_SOURCES.map(({ label, url }) => <a key={url} className="underline" href={url} target="_blank" rel="noreferrer">{label}</a>)}
      </p>
    </div>
  );
}
