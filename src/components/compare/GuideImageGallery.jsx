import React, { useState } from 'react';
import { Images } from 'lucide-react';
import { Panel } from '../ui';
import { GuideScreenshot } from '../ScenarioCareerGuide';

export default function GuideImageGallery({ title, intro, shots }) {
  const [index, setIndex] = useState(0);
  const shot = shots[index];

  return (
    <Panel className="space-y-3 p-4 sm:p-5" data-testid="guide-image-gallery">
      <div className="space-y-1">
        <h4 className="flex items-center gap-2 text-base font-extrabold text-ink">
          <Images aria-hidden="true" className="editorial-icon h-4 w-4 shrink-0 text-[var(--theme-accent)]" /> {title}
        </h4>
        <p className="text-sm leading-relaxed text-ink-secondary">{intro}</p>
      </div>
      <div className="grid items-start gap-3 lg:grid-cols-3">
        <div role="group" aria-label="Escolher captura do jogo" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
          {shots.map((entry, i) => (
            <button key={entry.url} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}
              className={'min-h-[40px] rounded-control border px-2.5 py-1.5 text-left text-xs font-bold ' +
                (i === index ? 'border-turf bg-turf-bg text-turf' : 'border-line bg-subsurface text-ink-secondary hover:border-turf')}>
              {entry.title}
            </button>
          ))}
        </div>
        <div className="min-w-0 lg:col-span-2" aria-live="polite">
          <GuideScreenshot key={shot.url} shot={shot} />
        </div>
      </div>
      <p className="text-xs text-ink-muted">
        Capturas do jogo © Cygames, via <a className="underline"
          href="https://gametora.com/umamusume/beginners-guide" target="_blank" rel="noreferrer">GameTora</a>.
        Abra a imagem para ver os detalhes no tamanho original.
      </p>
    </Panel>
  );
}
