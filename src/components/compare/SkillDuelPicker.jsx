import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Input, formatSkillRoleLabel } from '../ui';
import AnimatedDrawerBody from '../ui/AnimatedDrawerBody';
import GameSkillIcon from '../visuals/GameSkillIcon';
import { findSkillIconId } from '../../engine/skills/skillIconCatalog';

const GROUPS = [
  { key: 'evolved', label: 'Evoluídas', ink: 'text-sakura' },
  { key: 'gold', label: 'Gold', ink: 'text-gold-text' },
  { key: 'recovery', label: 'Recovery', ink: 'text-sky' },
  { key: 'passive', label: 'Passivas', ink: 'text-stat-wit-text' },
  { key: 'regular', label: 'Padrão', ink: 'text-ink-secondary' },
];
const PAGE_SIZE = 50;

function categoryFor(skill) {
  if (skill.isEvolved) return 'evolved';
  if (skill.isGold) return 'gold';
  const role = formatSkillRoleLabel(skill.role);
  if (role === 'Recovery') return 'recovery';
  if (role.startsWith('Passive')) return 'passive';
  return 'regular';
}

export default function SkillDuelPicker({ label, value, onChange, skills, initiallyOpen = false, onCancel }) {
  const panelId = useId();
  const trigger = useRef(null);
  const root = useRef(null);
  const [open, setOpen] = useState(initiallyOpen);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  useEffect(() => {
    if (!open) return undefined;
    const dismiss = (event) => {
      if (root.current && !root.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  const keyword = query.trim().toLowerCase();
  const current = skills.find((skill) => skill.skillName === value);
  const selectedGroup = GROUPS.find((group) => current && group.key === categoryFor(current));
  const getGroups = () => GROUPS.map((group) => ({
    ...group,
    options: skills.filter((skill) => categoryFor(skill) === group.key &&
      skill.skillName.toLowerCase().includes(keyword)),
  })).filter(({ options }) => options.length);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div ref={root} className="min-w-0"
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.stopPropagation();
          close();
          onCancel?.();
        }
      }}
    >
      <button ref={trigger} type="button" aria-label={value ? `Selecionar ${label}: ${value}` : `Selecionar ${label}`}
        aria-expanded={open} aria-controls={panelId}
        className="flex w-full items-center gap-2 rounded-control border border-line-strong bg-surface px-3 py-1.5 text-left text-xs font-bold"
        onClick={() => { setQuery(''); setLimit(PAGE_SIZE); setOpen(!open); }}
      >
        <GameSkillIcon iconId={findSkillIconId(value)} className="size-6" />
        <span className="flex-1 min-w-0 break-words">{value || 'Buscar no catálogo'}</span>
        {selectedGroup && <span className={`hidden shrink-0 sm:inline ${selectedGroup.ink}`}>{selectedGroup.label}</span>}
        <ChevronDown className="animated-drawer-chevron size-4 shrink-0 text-ink-muted" aria-hidden="true" />
      </button>
      <AnimatedDrawerBody id={panelId} open={open}>
        {() => {
          const grouped = getGroups();
          return <div className="mt-2 rounded-control border border-line bg-surface p-2 space-y-2">
          <Input type="search" aria-label={`Buscar ${label}`} placeholder="Buscar pelo nome..."
            autoFocus value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} />
          <div className="max-h-64 space-y-2 overflow-y-auto overscroll-contain">
            {grouped.map(({ key, label: groupLabel, ink, options }) => (
              <div key={key} role="group" aria-label={groupLabel}>
                <div className={`px-2 text-2xs font-black uppercase ${ink}`}>{groupLabel}</div>
                {options.slice(0, limit).map(({ skillName }) => (
                  <button key={skillName} type="button" aria-pressed={skillName === value}
                    className={`flex w-full min-h-10 items-center gap-2 rounded-control px-2 py-1 text-left text-xs font-bold ${skillName === value ? 'bg-subsurface' : 'hover:bg-subsurface'} ${ink}`}
                    onClick={() => { onChange(skillName); close(); }}
                  >
                    <GameSkillIcon iconId={findSkillIconId(skillName)} className="size-6" />
                    <span className="flex-1 min-w-0 break-words">{skillName}</span>
                    {skillName === value && <Check className="size-4 shrink-0" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            ))}
            {!grouped.length && <p className="px-2 py-1 text-xs text-ink-secondary">Nenhuma skill encontrada.</p>}
            {grouped.some(({ options }) => options.length > limit) && (
              <button type="button" className="min-h-10 px-2 text-xs font-bold editorial-accent"
                onClick={() => setLimit((count) => count + PAGE_SIZE)}>Mostrar mais skills</button>
            )}
          </div>
          </div>;
        }}
      </AnimatedDrawerBody>
    </div>
  );
}
