import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, X, Zap } from 'lucide-react';
import { Button, Panel, formatSkillRoleLabel } from '../ui';
import GameSkillIcon from '../visuals/GameSkillIcon';
import SkillDuelPicker from './SkillDuelPicker';
import { tierStyle } from './compareStyles';
import { findSkillIconId } from '../../engine/skills/skillIconCatalog';
import { buildSkillComparisonEntry, changeSkillComparisonSlot, createSkillComparisonSlots } from '../../engine/skills/skillGroupComparison';

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];
const ROLE_INK = {
  Recovery: 'text-sky',
  'Passive (Green)': 'text-stat-wit-text',
  Debuff: 'text-stat-guts-text',
  Speed: 'text-stat-speed-text',
  Acceleration: 'text-stat-power-text',
};

function SkillKind({ entry }) {
  const role = formatSkillRoleLabel(entry.role);
  return <span className={`text-2xs font-bold ${entry.kind === 'Gold' ? 'text-gold-text'
    : entry.kind === 'Evoluída' ? 'text-stat-guts-text' : ROLE_INK[role] || 'text-ink-secondary'}`}>
    {entry.kind === 'Padrão' ? role : entry.kind + ' · ' + role}
  </span>;
}

function renderSources(entry) {
  if (entry.isEvolved && entry.evoUmas?.length) return entry.evoUmas.join(' · ');
  if (!entry.cards.length) return 'Nenhuma carta mapeada';
  return <span title={entry.cards.map((card) => card.name).join(' · ')}>
    {entry.cards.slice(0, 2).map((card) => card.name).join(' · ')}
    {entry.cards.length > 2 && ` +${entry.cards.length - 2}`}
  </span>;
}

const ROWS = [
  ['Custo base', (s) => s.guide.costLabel || '—'],
  ['Efeito', (s) => s.guide.effectsList.length > 0
    ? <ul className={`space-y-1 font-semibold ${ROLE_INK[formatSkillRoleLabel(s.role)] || 'text-ink'}`}>
      {Array.from(new Set(s.guide.effectsList.map(({ label }) => label))).map((label) => <li key={label}>{label}</li>)}
    </ul>
    : <span className="text-ink-muted">Sem valor mapeado</span>],
  ['Duração', (s) => s.hasMetadata ? s.guide.durationLabel : '—'],
  ['Fase', (s) => s.hasMetadata ? s.guide.phaseLabel : '—'],
  ['Condição de ativação', (s) => <span className="whitespace-pre-line" title={s.conditionCode || undefined}>{s.condition.replace(/\) OU \(/g, ')\nOU (')}</span>],
  ['Distâncias', (s) => s.distancesLabel],
  ['Estilos', (s) => s.stylesLabel],
  ['Nota do comparador', (s) => s.compatible
    ? <span className={`inline-block theme-card-info rounded-chip border px-1.5 py-0.5 font-semibold ${tierStyle(s.tier)}`}>
      {s.tier} · {s.metaScore} pts
    </span>
    : <span className="text-ink-muted">Fora do filtro</span>],
  ['Fontes', renderSources],
];

export default function CompareSkillGroupPanel({ skills, selectedSkillName, distance, style }) {
  const [slots, setSlots] = useState(() => createSkillComparisonSlots([selectedSkillName]));
  const [picker, setPicker] = useState(null);
  const pickerRef = useRef(null);
  useEffect(() => {
    if (picker === null) return undefined;
    const dismiss = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) setPicker(null);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [picker]);
  const [compact, setCompact] = useState(true);
  const slotButtons = useRef([]);
  const allSkills = useMemo(() => new Map(skills.map((skill) => [skill.skillName, skill])), [skills]);
  const entries = slots.map((name) => {
    const skill = allSkills.get(name);
    return skill ? buildSkillComparisonEntry(skill, distance, style) : null;
  });
  const count = entries.filter(Boolean).length;
  const close = () => {
    setPicker(null);
    window.requestAnimationFrame(() => slotButtons.current[picker]?.focus());
  };
  const controls = 'sticky left-0 z-20 w-32 sm:w-40 p-2 sm:px-3 text-left border-r border-line';
  const cell = 'w-32 min-w-32 break-words p-2 text-center align-top border-r border-line last:border-r-0';

  return (
    <Panel accent="theme" className="space-y-3 p-3 sm:p-5 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-lg font-display font-extrabold text-ink">
            <Zap aria-hidden="true" className="editorial-icon size-4" /> Comparar até 6 skills
          </h3>
          <p className="text-xs text-ink-secondary">Um olhar lado a lado para efeitos, custo e condições. As notas usam os filtros de distância e estilo acima.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span aria-live="polite" className="text-xs font-bold text-ink-secondary">{count}/6 skills</span>
          <Button size="xs" variant="tertiary" disabled={!count} onClick={() => { setSlots(createSkillComparisonSlots()); setPicker(null); }}>
            Limpar skills
          </Button>
        </div>
      </div>

      {picker !== null && <div ref={pickerRef} className="space-y-2 rounded-control border border-line bg-surface p-3 max-w-lg">
        <div className="flex justify-between items-center gap-2">
          <strong className="text-sm text-ink">Escolher skill {LABELS[picker]}</strong>
          <button type="button" className="p-1.5 rounded-control hover:bg-subsurface" aria-label="Fechar seleção de skills" onClick={close}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <SkillDuelPicker key={picker} label={'Skill ' + LABELS[picker]} value={slots[picker] || ''}
          initiallyOpen onCancel={close}
          skills={skills.filter(({ skillName }) => !slots.some((name, i) => i !== picker && name === skillName))}
          onChange={(name) => { setSlots((current) => changeSkillComparisonSlot(current, picker, name)); close(); }} />
      </div>}

      <div className="flex flex-wrap items-center justify-between gap-2 md:hidden">
        <p className="text-xs text-ink-muted">
          {compact ? 'Seis colunas. Amplie para ler os detalhes completos.' : 'Deslize a tabela para ver as outras colunas.'}
        </p>
        <Button type="button" size="xs" variant="tertiary" onClick={() => setCompact((value) => !value)}>
          {compact ? 'Ampliar tabela' : 'Encaixar 6 skills'}
        </Button>
      </div>
      <div role="region" aria-label="Tabela comparativa de skills" tabIndex={0} data-compact={compact}
        className="compare-skills-table relative isolate max-w-full overflow-x-auto rounded-control border border-line">
        <table className="w-full min-w-max border-separate border-spacing-0 text-xs">
          <caption className="sr-only">Efeitos e condições de até seis skills</caption>
          <thead>
            <tr className="bg-subsurface">
              <th scope="col" className={`${controls} bg-subsurface text-ink`}>Skill</th>
              {entries.map((entry, i) => (
                <th scope="col" key={LABELS[i]} className={cell}>
                  <div className="relative isolate">
                    <button type="button" ref={(element) => { slotButtons.current[i] = element; }}
                      aria-label={(entry ? 'Trocar' : 'Adicionar') + ' skill ' + LABELS[i]}
                      title={entry?.skillName}
                      onClick={() => setPicker((current) => current === i ? null : i)}
                      className={`compare-skills-pick w-full min-h-20 rounded-control border p-1.5 flex flex-col items-center justify-center gap-1 hover:border-line-strong ${entry ? 'border-transparent text-ink' : 'border-dashed border-line text-ink-secondary'}`}>
                      {entry ? <>
                        <GameSkillIcon iconId={findSkillIconId(entry.skillName)} className="compare-skills-icon size-7" />
                        <span className="compare-skills-name w-28 break-words font-bold">{entry.skillName}</span>
                        <span className="compare-skills-kind"><SkillKind entry={entry} /></span>
                      </> : <><Plus className="size-4" aria-hidden="true" /><span><span className="compare-skills-slot-word">Skill </span>{LABELS[i]}</span></>}
                    </button>
                    {entry && <button type="button" aria-label={'Remover skill ' + LABELS[i]}
                      onClick={() => { setSlots((current) => changeSkillComparisonSlot(current, i, null)); if (picker === i) close(); }}
                      className="compare-skills-remove absolute right-0 top-0 p-1 rounded-control border border-line bg-surface text-ink-secondary hover:text-ink">
                      <X className="size-3" aria-hidden="true" />
                    </button>}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, render], i) => {
              const bg = i % 2 ? 'bg-subsurface' : 'bg-surface';
              return <tr key={label} className={bg}>
                <th scope="row" className={`${controls} ${bg} font-semibold text-ink-secondary`}>{label}</th>
                {entries.map((entry, j) => <td className={cell} key={LABELS[j]}>
                  <div className="compare-skills-value w-28 mx-auto break-words">{entry ? render(entry) : '—'}</div>
                </td>)}
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
