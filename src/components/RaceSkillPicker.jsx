import React, { useId, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import GameSkillIcon from './visuals/GameSkillIcon';
import { Button, Input } from './ui';
import { RACE_SKILLS, searchRaceSkills, raceSkillLabel } from '../engine/umalatorRace';
import { matchesRaceSkillFilter, raceSkillTone, withRaceSkill } from '../engine/raceSkillPresentation';

const FILTERS = [
  ['all', 'Todas'], ['gray', 'Cinzas'], ['gold', 'Gold'], ['evolved', 'Evoluídas'],
  ['recovery', 'Recovery'], ['passive', 'Passivas'], ['unique', 'Unique'], ['inherited', 'Herdadas'],
];

const TONES = {
  gray: 'race-skill-gray',
  gold: 'border-gold-text/40 bg-gold-bg text-gold-text',
  evolved: 'border-sakura/40 bg-sakura-bg text-sakura',
  recovery: 'border-sky/40 bg-sky-bg text-sky',
  passive: 'border-stat-wit-text/40 bg-stat-wit-bg text-stat-wit-text',
  unique: 'border-stat-group-text/40 bg-stat-group-bg text-stat-group-text',
  inherited: 'border-stat-friend-text/40 bg-stat-friend-bg text-stat-friend-text',
};

function SkillIcon({ skill, className = 'size-8' }) {
  const tone = raceSkillTone(skill);
  return <GameSkillIcon iconId={skill.iconId}
    className={'rounded-chip border ' + TONES[tone] + ' ' + className} />;
}

function SkillBadges({ skill }) {
  const tone = raceSkillTone(skill);
  const rarity = skill.kind === 'normal' && tone === 'gray' ? 'Cinza' : raceSkillLabel(skill);
  return <span className="flex flex-wrap items-center gap-1">
    {!(skill.kind === 'normal' && skill.effect) && <span className={'rounded-chip px-1.5 py-0.5 border font-bold ' + TONES[tone]}>{rarity}</span>}
    {skill.effect && <span className={'rounded-chip px-1.5 py-0.5 border font-bold ' + TONES[skill.effect]}>{skill.effect === 'recovery' ? 'Recovery' : 'Passiva'}</span>}
  </span>;
}

function SkillSummary({ skill, trailing }) {
  return <div className="flex items-center gap-2 min-w-0">
    <SkillIcon key={skill.iconId} skill={skill} />
    <div className="min-w-0 flex-1 space-y-1">
      <span className="block break-words font-bold text-ink">{skill.name}</span>
      <SkillBadges skill={skill} />
    </div>
    {trailing}
  </div>;
}

export default function RaceSkillPicker({ ids, onChange, number, nativeId, umaName }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [limit, setLimit] = useState(15);
  const [mobileTab, setMobileTab] = useState('catalog');
  const [draft, setDraft] = useState(ids);
  const dialogRef = useRef(null);
  const buttonRef = useRef(null);
  const searchRef = useRef(null);
  const heading = useId();
  const side = number === 1 ? 'A' : 'B';
  const matches = useMemo(() => searchRaceSkills(query).filter((skill) => matchesRaceSkillFilter(skill, kind)), [query, kind]);
  const native = RACE_SKILLS.get(nativeId);
  const selected = ids.flatMap((id) => RACE_SKILLS.has(id) ? [RACE_SKILLS.get(id)] : []);
  const open = () => {
    setDraft(ids);
    setQuery('');
    setKind('all');
    setLimit(15);
    setMobileTab('catalog');
    dialogRef.current?.showModal();
    if (window.matchMedia('(pointer: fine)').matches) searchRef.current?.focus({ preventScroll: true });
  };
  const close = () => dialogRef.current?.close();
  const confirm = () => {
    if (draft.length !== ids.length || draft.some((id,i) => id !== ids[i])) onChange(draft);
    close();
  };
  return <div className="rounded-control border border-line bg-surface p-2.5 space-y-2 text-xs text-ink-secondary">
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <div>
        <p className="font-extrabold text-ink">Skills de corrida</p>
        <p>{selected.length} {selected.length === 1 ? 'extra selecionada' : 'extras selecionadas'}{native ? ' + Unique própria' : ''}</p>
      </div>
      <Button ref={buttonRef} size="xs" variant="tertiary" onClick={open} aria-haspopup="dialog"
        aria-label={'Selecionar skills da corredora ' + side}><Plus className="size-4" aria-hidden="true" /> Selecionar skills</Button>
    </div>
    {selected.length > 0 && <ul className="flex flex-wrap gap-1.5" aria-label={'Skills aplicadas à corredora ' + side}>
      {selected.slice(0,3).map((skill) => <li key={skill.id}
        className={'inline-flex items-center gap-1 rounded-chip border px-1 py-0.5 font-bold min-w-0 ' + TONES[raceSkillTone(skill)]}>
        <SkillIcon skill={skill} className="size-5" /> <span className="break-words">{skill.name}</span></li>)}
      {selected.length > 3 && <li className="self-center text-ink-muted">+{selected.length-3}</li>}
    </ul>}
    <dialog ref={dialogRef} aria-modal="true" onClick={(event) => { if (event.target === event.currentTarget) close(); }} onClose={() => buttonRef.current?.focus({ preventScroll: true })} aria-labelledby={heading}
      className="skill-picker-dialog m-auto w-11/12 max-w-4xl max-h-[88dvh] overflow-hidden rounded-card border border-line-strong bg-surface p-0 text-ink shadow-paper backdrop:bg-black/60">
      <div className="flex flex-col max-h-[86dvh]">
        <header className="flex items-start justify-between gap-2 border-b border-line px-3 py-2.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-turf">Corredora {side} · {umaName}</p>
            <h4 id={heading} className="font-display text-lg font-extrabold text-ink">Selecionar skills</h4>
          </div>
          <Button size="xs" variant="ghost" onClick={close} aria-label="Fechar seleção de skills"><X className="size-4" aria-hidden="true" /></Button>
        </header>
        <div className="md:hidden flex gap-1 px-3 pt-2" role="group" aria-label="Visualização de skills">
          <Button size="xs" variant={mobileTab === 'catalog' ? 'primary' : 'tertiary'} aria-pressed={mobileTab === 'catalog'} onClick={() => setMobileTab('catalog')}>Catálogo</Button>
          <Button size="xs" variant={mobileTab === 'picked' ? 'primary' : 'tertiary'} aria-pressed={mobileTab === 'picked'} onClick={() => setMobileTab('picked')}>Escolhidas ({draft.length})</Button>
        </div>
        <div className="skill-picker-scroll min-h-0 overflow-y-auto grid md:grid-cols-[minmax(0,1fr)_minmax(0,0.64fr)]">
          <section aria-label="Catálogo de skills" className={(mobileTab === 'catalog' ? 'block' : 'hidden') + ' md:block min-w-0 space-y-2 p-3 sm:p-4'}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-ink-muted" aria-hidden="true" />
              <Input ref={searchRef} type="search" aria-label={'Buscar skills ' + number} placeholder="Nome ou ID da skill" className="pl-9 min-w-0"
                value={query} onChange={(event) => { setQuery(event.target.value);setLimit(15); }} />
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por categoria">
              {FILTERS.map(([id, label]) => <button key={id} type="button" aria-pressed={kind === id}
                onClick={() => {setKind(id);setLimit(15);}} className={'theme-choice min-h-8 rounded-chip border px-2 font-bold text-xs ' +
                  (kind === id ? 'border-line bg-subsurface text-ink' : TONES[id] || 'border-line bg-subsurface text-ink-secondary')}>{label}</button>)}
            </div>
            <p aria-live="polite" className="text-xs text-ink-muted">{matches.length} {matches.length === 1 ? 'resultado' : 'resultados'} · {RACE_SKILLS.size} skills no catálogo</p>
            {matches.length === 0 ? <p className="rounded-control border border-line bg-subsurface p-3 text-sm text-ink-secondary">Nenhuma skill encontrada. Tente outro nome, ID ou filtro.</p> : (
              <ul className="space-y-1.5">
                {matches.slice(0,limit).map((skill) => {
                  const own = nativeId === skill.id;
                  const checked = own || draft.includes(skill.id);
                  const replaces = !checked && draft.some((id) => RACE_SKILLS.get(id)?.group === skill.group);
                  return <li key={skill.id} className={'rounded-control border p-2 ' + (TONES[raceSkillTone(skill)] + (raceSkillTone(skill) === 'gray' ? '' : ' theme-soft-pill') + (checked ? ' ring-1 ring-inset ring-[var(--theme-accent)]' : ''))}>
                    <SkillSummary skill={skill} trailing={<Button size="xs" variant={checked ? 'ghost' : 'tertiary'} disabled={checked}
                      aria-label={'Adicionar ' + skill.name + ' (' + raceSkillLabel(skill) + ', ' + skill.id + ')'}
                      onClick={() => setDraft((prev) => withRaceSkill(prev,skill,RACE_SKILLS))}>
                      {checked ? <Check className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                      {own ? 'Própria' : checked ? 'Ativa' : replaces ? 'Trocar' : 'Adicionar'}
                    </Button>} />
                  </li>;
                })}
              </ul>
            )}
            {matches.length > limit && <Button size="sm" variant="tertiary" onClick={() => setLimit(limit + 15)}>Mostrar mais</Button>}
          </section>
          <section aria-label="Skills escolhidas" className={(mobileTab === 'picked' ? 'block' : 'hidden') + ' md:block min-w-0 space-y-2 bg-subsurface p-3 sm:p-4 md:border-l md:border-line'}>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <h5 className="font-extrabold text-ink">Escolhidas ({draft.length})</h5>
              {draft.length > 0 && <Button size="xs" variant="ghost" onClick={() => setDraft([])}>Limpar extras</Button>}
            </div>
            {native && <div className="rounded-control border border-line bg-surface p-2 mb-2">
              <SkillSummary skill={native} /><p className="mt-1 text-xs text-ink-muted">Unique própria da corredora</p>
            </div>}
            {!draft.length ? <p className="text-xs text-ink-muted">Escolha extras no catálogo. Elas só entram na build ao aplicar.</p> : <ul className="space-y-1.5">
              {draft.flatMap((id) => {
                const skill = RACE_SKILLS.get(id);
                return skill ? [<li key={id} className={'rounded-control border p-2 ' + TONES[raceSkillTone(skill)] + (raceSkillTone(skill) === 'gray' ? '' : ' theme-soft-pill')}>
                  <SkillSummary skill={skill} trailing={<Button size="xs" variant="ghost"
                    aria-label={'Remover ' + skill.name + ' (' + raceSkillLabel(skill) + ')'}
                    onClick={() => setDraft((prev) => prev.filter((entry) => entry !== id))}><X className="size-4" aria-hidden="true" /></Button>} />
                </li>] : [];
              })}
            </ul>}
          </section>
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-3 py-2.5 sm:px-5 sm:py-3">
          <p className="mr-auto text-xs text-ink-secondary">{draft.length} {draft.length === 1 ? 'extra' : 'extras'} · mesma família troca a versão</p>
          <Button size="xs" variant="tertiary" onClick={close}>Cancelar</Button>
          <Button size="xs" className="theme-action" onClick={confirm}>Aplicar skills</Button>
        </footer>
      </div>
    </dialog>
  </div>;
}
