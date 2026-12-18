import React, { useMemo, useState } from 'react';
import { LibraryBig, Search } from 'lucide-react';
import { useInventoryPagination } from '../../hooks/useInventoryPagination';
import { SupportCardThumb, SupportTypeIcon } from '../GameVisuals';
import { formatUncapLabel } from '../gameVisualHelpers';
import InventoryPagination from '../inventory/InventoryPagination';
import SectionDrawer from '../SectionDrawer';
import { Button, Input, Panel, Pennant, Select } from '../ui';

const CARD_TYPES = [
  ['Speed', 'Speed'], ['Stamina', 'Stamina'], ['Power', 'Power'], ['Guts', 'Guts'],
  ['Wisdom', 'Wit'], ['Friend', 'Friend'], ['Group', 'Group'],
];
const TYPE_LABEL = Object.fromEntries(CARD_TYPES);
const COLLATOR = new Intl.Collator('pt-BR', { sensitivity: 'base' });
const normalize = (value) => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export default function SupportCardCatalog({ cards, ownedCards, selectedCardId, onInspect }) {
  const [query, setQuery] = useState('');
  const [rarity, setRarity] = useState('ALL');
  const [type, setType] = useState('ALL');
  const search = normalize(query).trim().split(/\s+/).filter(Boolean);
  const ordered = useMemo(() => [...cards].sort((a, b) =>
    COLLATOR.compare(a.name, b.name) || COLLATOR.compare(a.title, b.title) || a.id.localeCompare(b.id)
  ), [cards]);
  const owned = useMemo(() => new Map(ownedCards.map((card) => [card.cardId, card])), [ownedCards]);
  const filtered = ordered.filter((card) => {
    if (rarity !== 'ALL' && rarity !== card.rarity) return false;
    if (type !== 'ALL' && type !== card.cardType) return false;
    if (!search.length) return true;
    const text = normalize([card.name, card.title, card.rarity, TYPE_LABEL[card.cardType], card.id].join(' '));
    return search.every((term) => text.includes(term));
  });
  const pagination = useInventoryPagination(filtered, JSON.stringify([search, rarity, type]));
  const filterActive = Boolean(search.length || rarity !== 'ALL' || type !== 'ALL');

  return (
    <section aria-label="Catálogo de cartas">
      <SectionDrawer variant="panel" defaultOpen
        icon={<LibraryBig className="size-4 editorial-icon" aria-hidden="true" />}
        title="Todas as cartas de suporte"
        subtitle="Explore o catálogo em ordem alfabética e abra qualquer carta para analisar."
        summary={cards.length + ' cartas no catálogo'} accentClass="text-sky">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 bg-subsurface rounded-control border border-line p-2">
            <div className="relative w-full sm:max-w-60">
              <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted pointer-events-none" aria-hidden="true" />
              <Input type="search" className="w-full bg-surface pl-8 text-xs" placeholder="Buscar nome ou título..."
                aria-label="Buscar no catálogo de cartas" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            <Select className="w-auto px-2 py-1.5 text-xs" value={rarity} aria-label="Raridade no catálogo de cartas"
              onChange={(event) => setRarity(event.target.value)}>
              <option value="ALL">Todas as raridades</option>
              {['SSR', 'SR', 'R'].map((value) => <option key={value} value={value}>{value}</option>)}
            </Select>
            <Select className="w-auto px-2 py-1.5 text-xs" value={type} aria-label="Tipo no catálogo de cartas"
              onChange={(event) => setType(event.target.value)}>
              <option value="ALL">Todos os tipos</option>
              {CARD_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
            {filterActive && <Button type="button" size="xs" variant="tertiary" onClick={() => { setQuery(''); setRarity('ALL'); setType('ALL'); }}>
              Limpar filtros
            </Button>}
          </div>
          {filtered.length ? (
            <>
              {pagination.pageCount === 1 && <p aria-live="polite" className="text-xs text-ink-secondary">
                {filtered.length === 1 ? '1 carta encontrada' : filtered.length + ' cartas encontradas'}
              </p>}
              <InventoryPagination label="cartas do catálogo" pagination={pagination} />
              <ul aria-label="Cartas nesta página" className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {pagination.items.map((card) => {
                  const copy = owned.get(card.id);
                  return (
                    <li key={card.id} className="min-w-0">
                      <Panel variant="subpanel" className="h-full min-w-0 p-2.5 flex flex-col justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <SupportCardThumb master={card} size="sm" uncapLevel={copy?.uncapLevel} cardLevel={copy?.cardLevel} />
                          <div className="min-w-0 space-y-1">
                            <h4 className="text-sm font-extrabold text-ink break-words">{card.name}</h4>
                            {card.title && <p className="text-2xs text-ink-secondary break-words">{card.title}</p>}
                            <div className="flex flex-wrap items-center gap-1.5 text-2xs font-bold text-ink-secondary">
                              <Pennant rarity={card.rarity} size="xs" />
                              <span className="inline-flex items-center gap-1">
                                <SupportTypeIcon type={card.cardType} size="2xs" />
                                {TYPE_LABEL[card.cardType] || card.cardType}
                              </span>
                              {copy && <span className="editorial-badge rounded-chip border px-1.5">Sua: {formatUncapLabel(copy.uncapLevel)}</span>}
                            </div>
                          </div>
                        </div>
                        <Button type="button" size="xs" variant="tertiary" className="self-end"
                          aria-label={'Analisar carta: ' + card.name + (card.title ? ' — ' + card.title : '') + ', ' + card.rarity}
                          aria-current={selectedCardId === card.id ? 'true' : undefined} onClick={() => onInspect(card.id)}>
                          Analisar carta
                        </Button>
                      </Panel>
                    </li>
                  );
                })}
              </ul>
              <InventoryPagination label="cartas do catálogo" pagination={pagination} bottom />
            </>
          ) : <p role="status" className="py-5 text-center text-xs text-ink-secondary">Nenhuma carta encontrada.</p>}
        </div>
      </SectionDrawer>
    </section>
  );
}
