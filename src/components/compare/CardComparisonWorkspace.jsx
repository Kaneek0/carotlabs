import React, { useState } from 'react';
import { Panel } from '../ui';
import CompareCardsPanel from './CompareCardsPanel';
import CompareCardGroupPanel from './CompareCardGroupPanel';

export default function CardComparisonWorkspace(props) {
  const [mode, setMode] = useState('analysis');
  const [openedGroup, setOpenedGroup] = useState(false);
  return (
    <div className="min-w-0 space-y-4">
      <Panel accent="theme" className="p-3 sm:p-4">
        <div role="group" aria-label="Visualização de cartas" className="flex flex-wrap gap-2">
          {[
            ['analysis', 'Analisar carta'],
            ['group', 'Comparar até 6 cartas'],
          ].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => {
              setMode(id);
              if (id === 'group') setOpenedGroup(true);
            }} className={`theme-choice rounded-control border px-3 py-2 text-sm font-bold ${mode === id ? 'bg-subsurface border-line-strong text-ink' : 'bg-surface border-line text-ink-secondary'}`}>
              {label}
            </button>
          ))}
        </div>
      </Panel>
      <div hidden={mode !== 'analysis'}><CompareCardsPanel {...props} /></div>
      {openedGroup && <div hidden={mode !== 'group'}><CompareCardGroupPanel {...props} /></div>}
    </div>
  );
}
