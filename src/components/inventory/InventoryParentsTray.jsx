import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  X,
  Search,
  ChevronDown,
  Check,
  Eye,
} from 'lucide-react';
import { UmaAvatar, ParentLineageIcon } from '../GameVisuals';
import { Button, Input, Panel, SakuraPetals } from '../ui';
import InventoryFilterDrawer from './InventoryFilterDrawer';
import InventoryPagination from './InventoryPagination';
import { useInventoryPagination } from '../../hooks/useInventoryPagination';
import {
  computeParentLineageSummary,
  getUmaMoeBaseId,
} from '../../engine/UmaMoeParentHelper';

import { lookupSkillMeta } from '../../engine/skills/classify';

const BLUE_OPTIONS = [
  { value: 'ALL', label: 'Todos Blue Sparks' },
  ...['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom']
    .map((value) => ({ value, label: value === 'Wisdom' ? 'Wit' : value })),
];
const SOURCE_OPTIONS = [
  { value: 'ALL', label: 'Todas Origens' },
  { value: 'owned', label: 'Meu Legado' },
  { value: 'friend', label: 'Empréstimo (Friend)' },
];

const PINK_APTITUDE_LABELS = {
  Turf: 'Turf',
  Dirt: 'Dirt',
  Sprint: 'Sprint',
  Mile: 'Mile',
  Medium: 'Medium',
  Long: 'Long',
  FrontRunner: 'Front Runner',
  PaceChaser: 'Pace Chaser',
  LateBloomer: 'Late Surger',
  EndRunner: 'End Closer',
};

const STAT_TEXT = {
  Speed: 'text-stat-speed-text',
  Stamina: 'text-stat-stamina-text',
  Power: 'text-stat-power-text',
  Guts: 'text-stat-guts-text',
  Wisdom: 'text-stat-wit-text',
};

const blueName = (key) => key === 'Wisdom' ? 'Wit' : key;
const pinkName = (key) => PINK_APTITUDE_LABELS[key] || key;
const ordered = (breakdown) => Object.entries(breakdown).sort((a, b) => b[1] - a[1]);

function SparkValue({ stars, name, tone = 'text-ink-secondary' }) {
  return (
    <span className="inline-flex min-w-0 items-baseline gap-1 rounded-chip bg-subsurface px-1.5 py-0.5 text-xs font-semibold">
      <span className={`shrink-0 font-mono font-extrabold tabular-nums ${tone}`}>{stars}★</span>
      <span className="min-w-0 break-words text-ink-secondary">{name}</span>
    </span>
  );
}

function SparkSummary({ lineage }) {
  return (
    <div className="grid min-w-0 gap-px overflow-hidden rounded-control border border-line bg-line sm:grid-cols-2">
      <div className="min-w-0 bg-surface p-2.5">
        <div className="mb-1 flex items-center justify-between gap-1">
          <span className="text-2xs font-bold uppercase tracking-wide text-ink-secondary">Blue Sparks</span>
          <span className="font-mono text-xs font-black tabular-nums text-sky">{lineage.totalBlueStars}★</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {ordered(lineage.blueBreakdown).map(([key, stars]) => (
            <SparkValue key={key} stars={stars} name={blueName(key)} tone={STAT_TEXT[key]} />
          ))}
        </div>
      </div>
      <div className="min-w-0 bg-surface p-2.5">
        <div className="mb-1 flex items-center justify-between gap-1">
          <span className="text-2xs font-bold uppercase tracking-wide text-ink-secondary">Pink Sparks</span>
          <span className="font-mono text-xs font-black tabular-nums text-sakura">{lineage.totalPinkStars}★</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {ordered(lineage.pinkBreakdown).map(([key, stars]) => (
            <SparkValue key={key} stars={stars} name={pinkName(key)} tone="text-sakura" />
          ))}
        </div>
      </div>
    </div>
  );
}

function inheritedUniqueName(master) {
  // Low-rarity initial versions use the pre-3-star skill in the character catalog.
  // A Unique Spark can only exist after unlocking the inheritable version.
  if (master?.baseRarity < 3) {
    const baseId = getUmaMoeBaseId(master);
    if (baseId) {
      const meta = lookupSkillMeta(100000 + (baseId - 1000) * 10 + 1);
      if (meta?.rarity === 'unique') return meta.name;
    }
  }
  return master?.uniqueSkillName;
}

function OriginRow({ master, label, blueStat, blueStars, pinkAptitude, pinkStars, uniqueStars, fallbackId, highlighted = false }) {
  const uniqueName = uniqueStars === 0 ? null : inheritedUniqueName(master);
  return (
    <div data-spark-origin-highlighted={highlighted ? 'true' : undefined}
      className={['min-w-0 rounded-control border p-2 flex flex-col gap-1.5',
        highlighted ? 'border-line-strong bg-surface-hover' : 'bg-surface border-transparent'].join(' ')}>
      <div className="flex items-center gap-2 min-w-0">
        <UmaAvatar master={master} size="xs" />
        <div className="min-w-0">
          <div className={['text-2xs font-bold uppercase tracking-wide', highlighted ? 'editorial-accent' : 'text-ink-secondary'].join(' ')}>{label}{highlighted && ' · Em destaque'}</div>
          <div className="break-words text-xs font-extrabold leading-tight text-ink">{master?.name || fallbackId}</div>
          {master?.title && <div className="break-words text-2xs text-ink-secondary">{master.title}</div>}
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        <SparkValue stars={blueStars} name={blueName(blueStat)} tone={STAT_TEXT[blueStat]} />
        <SparkValue stars={pinkStars} name={pinkName(pinkAptitude)} tone="text-sakura" />
        <SparkValue stars={uniqueStars ?? 3} name="Unique" tone="text-gold-text" />
      </div>
      {uniqueName && (
        <div className="text-2xs text-ink-secondary break-words">{uniqueName}</div>
      )}
    </div>
  );
}

function ParentOrigins({ repo, parent, master, lineage, origin }) {
  return (
    <section aria-label="Distribuição da linhagem" className="rounded-control border border-line bg-subsurface p-2.5 space-y-2">
      <div className="flex items-center gap-1.5 text-2xs font-bold uppercase tracking-wide text-ink-secondary">
        <ParentLineageIcon className="w-4 h-4 text-stat-group-text" />
        Distribuição da linhagem
      </div>
      <OriginRow master={master} fallbackId={parent.umaId} label="Parent" highlighted={origin === "ownStars"}
        blueStat={lineage.ownBlueStat} blueStars={lineage.ownBlueStars}
        pinkAptitude={lineage.ownPinkAptitude} pinkStars={lineage.ownPinkStars}
        uniqueStars={parent.uniqueStars} />
      {lineage.hasGrandparents && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 border-l-2 border-line pl-2">
          {(parent.legacyOrigin || []).map((gp, idx) => gp?.umaId && (
            <OriginRow key={idx} master={repo.getUma(gp.umaId)} fallbackId={gp.umaId}
              label={`Avó ${idx + 1}`} {...gp} highlighted={origin === "gp" + (idx + 1) + "Stars"} />
          ))}
        </div>
      )}
    </section>
  );
}

function sparkOriginOptions(legacyOrigin) {
  return [{ key: 'ownStars', label: 'P', name: 'Parent' },
    ...(legacyOrigin || []).flatMap((gp, idx) => gp?.umaId ? [{ key: 'gp' + (idx + 1) + 'Stars', label: 'A' + (idx + 1), name: 'Avó ' + (idx + 1) }] : [])];
}

function WhiteSparkMatrix({ lineage, legacyOrigin, origin }) {
  const rows = lineage.whiteBreakdown;
  const sources = sparkOriginOptions(legacyOrigin);
  const active = sources.find((src) => src.key === origin);
  const activeRows = active ? rows.filter((row) => row[active.key] > 0) : [];
  return (
    <section aria-label="White Sparks da linhagem" className="rounded-control border border-line bg-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-1 bg-subsurface px-2.5 py-2">
        <h5 className="text-xs font-bold text-ink">White Sparks</h5>
        <span className="text-2xs font-semibold text-ink-secondary">{rows.length} distintos · {rows.reduce((sum, row) => sum + row.totalStars, 0)}★</span>
      </div>
      {active && (
        <div className="px-2.5 py-1.5 border-b border-line bg-surface-hover text-2xs font-semibold editorial-accent" aria-live="polite">
          {active.name}: {activeRows.length} White Sparks · {activeRows.reduce((sum, row) => sum + row[active.key], 0)}★
        </div>
      )}
      {rows.length === 0 ? <p className="p-2.5 text-xs text-ink-secondary">Nenhum White Spark registrado.</p> : (
        <>
          <table className="w-full table-fixed text-left text-2xs" aria-label="White Sparks por origem e total">
            <colgroup><col />{sources.map((src) => <col key={src.key} className="w-[12%]" />)}<col className="w-[15%]" /></colgroup>
            <thead className="border-b border-line text-ink-secondary">
              <tr><th scope="col" className="py-1.5 pl-2.5 pr-1 font-semibold">Spark</th>
                {sources.map((src) => <th key={src.key} scope="col" className={['py-1.5 text-center font-semibold', origin === src.key ? 'bg-surface-hover editorial-accent font-black' : ''].join(' ')} title={src.name} aria-label={src.name}>{src.label}</th>)}
                <th scope="col" className="py-1.5 text-center font-bold">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} data-spark-highlighted={active && row[active.key] > 0 ? 'true' : undefined}
                  className={['border-b border-line last:border-b-0', active && row[active.key] > 0 ? 'bg-surface-hover' : 'even:bg-subsurface/60'].join(' ')}>
                  <th scope="row" className={['py-1.5 pl-2.5 pr-1 font-semibold break-words', active && row[active.key] > 0 ? 'editorial-accent' : 'text-ink'].join(' ')}>{row.name}</th>
                  {sources.map((src) => <td key={src.key} className={['py-1.5 text-center font-mono tabular-nums',
                    origin === src.key && row[src.key] > 0 ? 'font-black editorial-accent' : 'text-ink-secondary'].join(' ')}>{row[src.key] > 0 ? row[src.key] : '—'}</td>)}
                  <td className="py-1.5 text-center font-mono font-black tabular-nums text-gold-text">{row.totalStars}★</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-2xs text-ink-secondary px-2.5 py-1.5 border-t border-line">
            {sources.map((src) => `${src.label}: ${src.name}`).join(' · ')}
          </div>
        </>
      )}
    </section>
  );
}

function CompactSparkSummary({ parent, lineage }) {
  const whiteStars = lineage.whiteBreakdown.reduce((sum, row) => sum + row.totalStars, 0);
  return (
    <div className="rounded-control border border-line bg-surface divide-y divide-line">
      <div className="px-2 py-1.5">
        <div className="flex items-center justify-between gap-1 text-2xs font-bold text-ink-secondary">
          <span>Blue Sparks</span><span className="font-mono text-sky tabular-nums">{lineage.totalBlueStars}★</span>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-xs font-semibold text-ink-secondary">
          {ordered(lineage.blueBreakdown).map(([key, stars]) => (
            <span key={key} className="min-w-0 break-words"><strong className={STAT_TEXT[key]}>{stars}★</strong> {blueName(key)}</span>
          ))}
        </div>
      </div>
      <div className="px-2 py-1.5">
        <div className="flex items-center justify-between gap-1 text-2xs font-bold text-ink-secondary">
          <span>Pink Sparks</span><span className="font-mono text-sakura tabular-nums">{lineage.totalPinkStars}★</span>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-xs font-semibold text-ink-secondary">
          {ordered(lineage.pinkBreakdown).map(([key, stars]) => (
            <span key={key} className="min-w-0 break-words"><strong className="text-sakura">{stars}★</strong> {pinkName(key)}</span>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 divide-x divide-line">
        <div className="min-w-0 px-2 py-1.5">
          <div className="text-2xs font-bold text-ink-secondary">Unique · Parent</div>
          <div className="text-xs font-extrabold text-gold-text">{parent.uniqueStars ?? 3}★</div>
        </div>
        <div className="min-w-0 px-2 py-1.5">
          <div className="text-2xs font-bold text-ink-secondary">White Sparks</div>
          <div className="text-xs font-extrabold text-ink tabular-nums">{lineage.whiteBreakdown.length} <span className="text-2xs font-semibold text-ink-secondary">· {whiteStars}★</span></div>
        </div>
      </div>
    </div>
  );
}

function ParentDetailsButton({ repo, parent, master, lineage }) {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState('all');
  const origins = [{ key: 'all', name: 'Todos' }, ...sparkOriginOptions(parent.legacyOrigin)];
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const headingId = useId();
  const name = master?.name || parent.umaId;

  useEffect(() => {
    if (open && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [open]);

  return (
    <>
      <Button ref={triggerRef} size="xs" variant="tertiary" className="flex-1 min-w-0 min-h-9"
        aria-haspopup="dialog" aria-label={'Ver detalhes de ' + name} onClick={() => { setOrigin('all'); setOpen(true); }}>
        <Eye className="size-3.5 shrink-0" aria-hidden="true" /> Detalhes
      </Button>
      {open && (
        <dialog ref={dialogRef} aria-modal="true" aria-labelledby={headingId}
          onClose={() => { setOpen(false); triggerRef.current?.focus({ preventScroll: true }); }}
          onClick={(event) => { if (event.target === event.currentTarget) dialogRef.current?.close(); }}
          className="skill-picker-dialog m-auto w-11/12 max-w-2xl max-h-[90dvh] overflow-hidden rounded-card border border-line-strong bg-surface p-0 text-ink shadow-paper backdrop:bg-black/60">
          <div className="flex flex-col max-h-[88dvh]">
            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-2.5 sm:px-5 sm:py-4">
              <div className="min-w-0 flex items-center gap-2">
                <UmaAvatar master={master} size="sm" />
                <div className="min-w-0">
                  <div className="text-2xs font-bold text-ink-secondary">Detalhes dos Sparks · {parent.source === 'friend' ? 'Empréstimo' : 'Meu Legado'}</div>
                  <h4 id={headingId} className="font-display text-base font-extrabold text-ink break-words">{name}</h4>
                  {master?.title && <div className="text-xs text-ink-secondary break-words">{master.title}</div>}
                </div>
              </div>
              <Button variant="ghost" size="sm" aria-label="Fechar detalhes de Parent" onClick={() => dialogRef.current?.close()}>
                <X className="size-4" aria-hidden="true" />
              </Button>
            </header>
            <div className="shrink-0 border-b border-line bg-subsurface px-3 py-2 sm:px-5">
              <div role="group" aria-label="Destacar origem dos Sparks" className="flex flex-wrap items-center gap-1.5">
                <span className="text-2xs font-bold text-ink-secondary mr-1">Destacar:</span>
                {origins.map((item) => (
                  <button type="button" key={item.key} aria-pressed={origin === item.key}
                    onClick={() => setOrigin(item.key)}
                    className="theme-choice rounded-control border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-ink-secondary">
                    {item.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="skill-picker-scroll min-h-0 overflow-y-auto space-y-3 px-3 py-3 sm:px-5 sm:py-4">
              <SparkSummary lineage={lineage} />
              <ParentOrigins repo={repo} parent={parent} master={master} lineage={lineage} origin={origin} />
              <WhiteSparkMatrix lineage={lineage} legacyOrigin={parent.legacyOrigin} origin={origin} />
              {parent.note && <div className="rounded-control border border-line bg-subsurface p-2.5 text-xs text-ink-secondary break-words">{parent.note}</div>}
            </div>
            <footer className="flex shrink-0 justify-end border-t border-line px-3 py-2 sm:px-5">
              <Button size="xs" variant="tertiary" onClick={() => dialogRef.current?.close()}>Fechar</Button>
            </footer>
          </div>
        </dialog>
      )}
    </>
  );
}

export default function InventoryParentsTray({
  repo,
  ownedParents,
  filteredOwnedParents,
  normalizedParentSearch,
  inventoryParentSearch,
  setInventoryParentSearch,
  inventoryParentBlueFilter,
  setInventoryParentBlueFilter,
  inventoryParentSourceFilter,
  setInventoryParentSourceFilter,
  isParentsTrayOpen,
  setIsParentsTrayOpen,
  selectedDeleteParentIds,
  setSelectedDeleteParentIds,
  selectedParentSet,
  toggleDeleteParentSelection,
  handleBulkDeleteParents,
  handleRemoveParent,
  openAddParentModal,
  openEditParentModal,
}) {
  const pagination = useInventoryPagination(filteredOwnedParents, JSON.stringify([normalizedParentSearch, inventoryParentBlueFilter, inventoryParentSourceFilter]));
  const displayedParents = pagination.items;
  return (
    <Panel accent="group" className="inventory-filter-host overflow-hidden">
      <div className="px-3 py-3 sm:px-5 sm:py-4 flex flex-wrap justify-between items-center gap-3 bg-surface">
        <button
          type="button"
          aria-expanded={isParentsTrayOpen}
          onClick={() => setIsParentsTrayOpen((prev) => !prev)}
          className="flex items-center gap-2.5 text-left group"
        >
          <span className="p-1.5 rounded-control bg-subsurface border border-line text-stat-group-text group-hover:border-stat-group-text transition-colors">
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isParentsTrayOpen ? '' : '-rotate-90'
              }`}
            />
          </span>
          <h3 className="font-display font-extrabold text-lg flex items-center gap-2.5 text-stat-group-text">
            <span className="w-8 h-8 rounded-control bg-stat-group-bg border border-stat-group-text/40 flex items-center justify-center shrink-0">
              <ParentLineageIcon className="w-5 h-5 text-stat-group-text" />
            </span>
            <span className="flex items-center gap-2">
              <span>Parentes</span>
              <span className="px-2 py-0.5 rounded-pill bg-subsurface border border-line font-mono text-xs font-extrabold text-ink-secondary tabular-nums">
                {normalizedParentSearch ||
                inventoryParentBlueFilter !== 'ALL' ||
                inventoryParentSourceFilter !== 'ALL'
                  ? `${filteredOwnedParents.length}/${ownedParents.length}`
                  : ownedParents.length}
              </span>
            </span>
          </h3>
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={openAddParentModal}
            className="px-3 py-1.5 rounded-control inventory-tray-action [--tray-action-ink:var(--stat-group-text)] bg-subsurface border border-line hover:border-line-strong hover:opacity-90 text-xs font-bold text-stat-group-text flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Novo Parente
          </button>
          <Button
            type="button"
            variant="tertiary"
            size="xs"
            aria-expanded={isParentsTrayOpen}
            aria-label={`${isParentsTrayOpen ? 'Recolher' : 'Abrir'} bandeja de Parentes`}
            onClick={() => setIsParentsTrayOpen((prev) => !prev)}
          >
            {isParentsTrayOpen ? 'Recolher bandeja' : 'Abrir bandeja'}
          </Button>
        </div>
      </div>

      {!isParentsTrayOpen ? (
        <button
          type="button"
          onClick={() => setIsParentsTrayOpen(true)}
          className="w-full px-3 pb-3 pt-2 sm:px-5 sm:pb-4 border-t border-line flex items-center justify-between gap-2 sm:gap-3 text-left hover:bg-surface-hover transition-colors"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-hidden min-w-0 flex-1">
            {ownedParents.slice(0, 10).map((p, idx) => {
              const m = repo.getUma(p.umaId);
              return (
                <div key={p.id} className={idx >= 3 ? 'hidden sm:block shrink-0' : 'shrink-0'}>
                  <UmaAvatar master={m} size="xs" />
                </div>
              );
            })}
            {ownedParents.length > 3 && (
              <span className="inline-flex sm:hidden px-2 py-1 rounded-control bg-stat-group-bg border border-stat-group-text/40 text-xs font-bold text-stat-group-text shrink-0 whitespace-nowrap">
                +{ownedParents.length - 3}
              </span>
            )}
            {ownedParents.length > 10 && (
              <span className="hidden sm:inline-flex px-2 py-1 rounded-control bg-stat-group-bg border border-stat-group-text/40 text-xs font-bold text-stat-group-text shrink-0 whitespace-nowrap">
                +{ownedParents.length - 10}
              </span>
            )}
            {ownedParents.length === 0 && (
              <span className="text-xs text-ink-muted">
                Nenhuma cavalinha de parente cadastrada.
              </span>
            )}
          </div>
          <span className="text-xs font-semibold text-ink-secondary shrink-0 whitespace-nowrap">
            <span className="hidden sm:inline">Clique para expandir</span>
            <span className="sm:hidden">Expandir</span>
          </span>
        </button>
      ) : (
        <div className="px-3 pb-3 pt-3 sm:px-5 sm:pb-5 border-t border-line space-y-4">
          <div className="flex flex-wrap items-center gap-2 p-2 rounded-control bg-subsurface/60 border border-line">
            <div className="relative min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                value={inventoryParentSearch}
                onChange={(e) => setInventoryParentSearch(e.target.value)}
                placeholder="Buscar parente, spark azul, pink, white ou nota..."
                className="h-9 bg-surface pl-8 pr-7 py-0 text-xs focus:border-stat-group-text"
              />
              {inventoryParentSearch && (
                <button
                  type="button"
                  onClick={() => setInventoryParentSearch('')}
                  aria-label="Limpar busca de parentes"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <InventoryFilterDrawer label="Filtrar parentes por Blue Spark"
              value={inventoryParentBlueFilter} onChange={setInventoryParentBlueFilter}
              options={BLUE_OPTIONS} />
            <InventoryFilterDrawer label="Filtrar parentes por origem"
              value={inventoryParentSourceFilter} onChange={setInventoryParentSourceFilter}
              options={SOURCE_OPTIONS} />

            {filteredOwnedParents.length > 0 &&
              (() => {
                const allVisibleSelected = displayedParents.every((p) =>
                  selectedParentSet.has(p.id)
                );
                return (
                  <button
                    type="button"
                    aria-pressed={allVisibleSelected}
                    onClick={() => {
                      if (allVisibleSelected) {
                        const visibleSet = new Set(displayedParents.map((p) => p.id));
                        setSelectedDeleteParentIds((prev) =>
                          prev.filter((id) => !visibleSet.has(id))
                        );
                      } else {
                        setSelectedDeleteParentIds((prev) =>
                          Array.from(
                            new Set([...prev, ...displayedParents.map((p) => p.id)])
                          )
                        );
                      }
                    }}
                    className={`h-9 px-3 rounded-control border text-xs font-bold inline-flex items-center transition-colors ${
                      allVisibleSelected
                        ? 'bg-subsurface border-line-strong text-stat-group-text'
                        : 'bg-surface border-line-strong text-stat-group-text/90 hover:border-stat-group-text hover:bg-stat-group-bg/40'
                    }`}
                  >
                    {allVisibleSelected
                      ? 'Desmarcar página'
                      : `Selecionar página (${displayedParents.length})`}
                  </button>
                );
              })()}
          </div>

          {selectedDeleteParentIds.length > 0 && (
            <div className="bg-subsurface border border-line rounded-control px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-stat-group-text">
                {selectedDeleteParentIds.length}{' '}
                {selectedDeleteParentIds.length === 1
                  ? 'parente selecionado'
                  : 'parentes selecionados'}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="tertiary"
                  size="xs"
                  onClick={() => setSelectedDeleteParentIds([])}
                >
                  Limpar seleção
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="xs"
                  onClick={handleBulkDeleteParents}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir {selectedDeleteParentIds.length}
                </Button>
              </div>
            </div>
          )}

          {filteredOwnedParents.length === 0 ? (
            <Panel
              variant="subpanel"
              className="relative overflow-hidden py-8 px-4 text-center space-y-3"
            >
              <SakuraPetals />
              <p className="relative z-10 text-xs font-semibold text-ink-secondary max-w-lg mx-auto leading-relaxed">
                {ownedParents.length === 0
                  ? 'Seu pátio de legados ainda está livre. Cadastre Parentes próprios ou de empréstimo com Blue, Pink e White Sparks para priorizá-los no Simulador e no Team Trials.'
                  : 'Nenhum parente encontrado para este filtro.'}
              </p>
              {ownedParents.length === 0 ? (
                <div className="relative z-10">
                  <Button
                    type="button"
                    variant="tertiary"
                    size="sm"
                    onClick={openAddParentModal}
                    className="bg-stat-group-bg text-stat-group-text border-stat-group-text/70 border-b-stat-group-text hover:opacity-90"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar Parente
                  </Button>
                </div>
              ) : (
                (inventoryParentSearch ||
                  inventoryParentBlueFilter !== 'ALL' ||
                  inventoryParentSourceFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setInventoryParentSearch('');
                      setInventoryParentBlueFilter('ALL');
                      setInventoryParentSourceFilter('ALL');
                    }}
                    className="relative z-10 min-h-[40px] sm:min-h-0 px-3 text-xs font-bold text-stat-group-text hover:underline"
                  >
                    Limpar filtros
                  </button>
                )
              )}
            </Panel>
          ) : (
            <div className="space-y-3">
              <InventoryPagination label="Parents" pagination={pagination} />
                <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                  {displayedParents.map((p) => {
                    const master = repo.getUma(p.umaId);
                    const lineage = computeParentLineageSummary(p);
                    const isSelected = selectedParentSet.has(p.id);
                    return (
                      <article
                        key={p.id}
                        aria-label={master?.name || p.umaId}
                        className={`border p-2.5 rounded-card flex flex-col gap-2 min-w-0 h-full transition-colors ${
                          isSelected
                            ? 'border-turf-solid/60 bg-surface-hover'
                            : 'bg-subsurface border-line hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            aria-label={`Selecionar parente ${master?.name || p.umaId}`}
                            onClick={() => toggleDeleteParentSelection(p.id)}
                            title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                            className={`w-5 h-5 rounded-chip flex items-center justify-center border shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-sakura-solid border-sakura-solid text-sakura-on'
                                : 'bg-surface border-line-strong text-transparent hover:border-stat-group-text'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <UmaAvatar master={master} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <div
                                title={master?.name || p.umaId}
                                className="font-bold text-ink text-xs line-clamp-2 leading-tight"
                              >
                                {master?.name || p.umaId}
                              </div>
                              <span
                                className={`text-2xs px-1.5 py-0.5 rounded-chip font-extrabold shrink-0 ${
                                  p.source === 'friend'
                                    ? 'bg-stat-group-bg text-stat-group-text'
                                    : 'bg-subsurface text-ink-secondary'
                                }`}
                              >
                                {p.source === 'friend' ? 'Friend' : 'Meu'}
                              </span>
                            </div>
                            {master?.title && (
                              <div className="text-2xs text-ink-secondary font-semibold truncate">
                                [{master.title}]
                              </div>
                            )}
                          </div>
                        </div>

                        {p.note && <div title={p.note} className="text-2xs text-ink-secondary truncate">{p.note}</div>}
                        <CompactSparkSummary parent={p} lineage={lineage} />

                        <div className="flex items-center gap-1.5 mt-auto">
                          <ParentDetailsButton repo={repo} parent={p} master={master} lineage={lineage} />
                          <button
                            type="button"
                            onClick={() => openEditParentModal(p)}
                            className="size-9 flex shrink-0 items-center justify-center bg-surface border border-line hover:border-stat-group-text rounded-control text-ink-secondary"
                            title="Editar Parente"
                            aria-label={`Editar parente ${master?.name || p.umaId}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveParent(p.id)}
                            className="size-9 flex shrink-0 items-center justify-center bg-surface border border-line hover:bg-sakura-bg text-ink-secondary hover:text-sakura rounded-control"
                            title="Remover"
                            aria-label={`Remover parente ${master?.name || p.umaId}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              <InventoryPagination label="Parents" pagination={pagination} bottom />
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
