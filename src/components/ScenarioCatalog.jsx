import React, { useState } from 'react';
import SectionDrawer from './SectionDrawer';
import AnimatedSelect from './ui/AnimatedSelect';
import catalogArt from '../data/scenarioCatalogArt.json';
import { PERFORMANCE_TYPES, SHOP_GROUPS, SHOP_PICKS, SONG_GROUPS, SONG_PICKS } from '../data/scenarioCatalogs';

const SHOP_SOURCE = 'https://mihonostudios.com/database/items/trackblazer';
const SONG_SOURCE = 'https://mihonostudios.com/pt-br/scenarios/grand-concert';

const SHOP_PICK_ART = {
  'Vita 40 / Vita 65': ['Vita 40', 'Vita 65'],
  'Empowering Megaphone + Ankle Weights': ['Empowering Megaphone', 'Speed Ankle Weights'],
};

function CatalogArt({ name, isShop }) {
  const path = catalogArt[name];
  if (!path) return null;
  return (
    <img src={import.meta.env.BASE_URL + path} alt="" width={40} height={40}
      loading="lazy" decoding="async" data-catalog-art={name}
      className={'size-10 shrink-0 object-contain ' + (isShop ? '' : 'rounded-control')} />
  );
}

export function ShopBestBuys() {
  return (
    <section aria-label="Melhores compras da Pro Shop" className="space-y-2.5" data-testid="trackblazer-shop-picks">
      <h6 className="text-sm font-extrabold text-ink">Melhores compras: o que pegar e quando</h6>
      <p className="text-xs text-ink-secondary">Com poucas moedas, primeiro garanta que consegue jogar o próximo turno bom. Use os multiplicadores quando o treino já estiver rendendo.</p>
      <ul className="grid gap-2 lg:grid-cols-2">
        {SHOP_PICKS.map(([name, timing, why, skip]) => (
          <li key={name} className="min-w-0 space-y-1 rounded-control border border-line bg-surface p-2.5 text-xs leading-relaxed text-ink-secondary">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex shrink-0 items-center">
                {(SHOP_PICK_ART[name] || [name]).map((item) => <CatalogArt key={item} name={item} isShop />)}
              </div>
              <strong className="min-w-0 text-sm text-ink">{name}</strong>
            </div>
            <p className="font-bold editorial-accent">{timing}</p>
            <p>{why}</p>
            <p><strong>Quando passar:</strong> {skip}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function performanceCost(cost) {
  return cost.flatMap((value, index) => value ? [PERFORMANCE_TYPES[index] + ' ' + value] : []).join(' · ');
}

export function SongBestBuys() {
  return (
    <section aria-label="Melhores compras de Grand Concert" className="space-y-2.5" data-testid="grand-concert-song-picks">
      <h6 className="text-sm font-extrabold text-ink">Melhores músicas: o que comprar e quando</h6>
      <p className="text-xs text-ink-secondary">Cedo, priorize bônus que rendem a cada treino. Perto do fim, corrija um atributo ou complete as 18 músicas em vez de esperar pela opção perfeita.</p>
      <ul className="grid gap-2 lg:grid-cols-2">
        {SONG_PICKS.map(([name, timing, why, skip]) => {
          const song = SONG_GROUPS.flatMap(({ rows }) => rows).find(([title]) => title === name);
          return (
            <li key={name} className="min-w-0 space-y-1 rounded-control border border-line bg-surface p-2.5 text-xs leading-relaxed text-ink-secondary">
              <div className="flex min-w-0 items-center gap-2">
                <CatalogArt name={name} />
                <div className="min-w-0">
                  <strong className="text-sm text-ink">{name}</strong>
                  <p className="font-bold editorial-accent">{timing}</p>
                </div>
              </div>
              {song && <p><strong>Custo:</strong> {performanceCost(song[1])}</p>}
              <p>{why}</p>
              <p><strong>Quando passar:</strong> {skip}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function ScenarioCatalog({ id }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const isShop = id === 'scenario_mnt';
  const groups = isShop ? SHOP_GROUPS : SONG_GROUPS;
  const total = groups.reduce((sum, group) => sum + group.rows.length, 0);
  const normalized = search.trim().toLowerCase();
  const visible = groups.filter((group) => !filter || group.label === filter)
    .map((group) => ({ ...group, rows: group.rows.filter(([name]) => name.toLowerCase().includes(normalized)) }))
    .filter(({ rows }) => rows.length);
  const count = visible.reduce((sum, group) => sum + group.rows.length, 0);
  const title = isShop ? 'Itens da Pro Shop' : 'Músicas de Lessons';
  return (
    <SectionDrawer title={title} subtitle={isShop ? '53 itens · preços-base e efeitos' : '21 músicas compráveis · custo e disponibilidade'}>
      <div className="min-w-0 space-y-3 text-sm text-ink-secondary" data-testid={isShop ? 'trackblazer-shop-catalog' : 'grand-concert-song-catalog'}>
        <p>{isShop
          ? 'O estoque muda a cada seis turnos. Os preços são em Shop Coins, antes de descontos. Megaphones não se somam entre si, nem os dois Cleat Hammers.'
          : 'O custo é em Performance. O primeiro efeito vale assim que você aprende a música; o Concert Bonus fica ativo depois de apresentá-la.'}</p>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-bold">Buscar {isShop ? 'item' : 'música'}
            <input className="w-full min-w-0 rounded-control border border-line bg-surface px-2.5 py-2 text-sm text-ink"
              type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-bold">{isShop ? 'Categoria' : 'Liberação'}
            <AnimatedSelect aria-label={isShop ? "Categoria de item" : "Liberação da música"}
              value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">{isShop ? 'Todas as categorias' : 'Todas as etapas'}</option>
              {groups.map(({ label }) => <option key={label} value={label}>{label}</option>)}
            </AnimatedSelect>
          </label>
        </div>
        <p aria-live="polite" className="text-xs font-semibold">{count} de {total} {isShop ? 'itens' : 'músicas'}</p>
        {visible.map(({ label, rows }) => (
          <section key={label} className="space-y-1.5">
            <h6 className="text-xs font-extrabold editorial-accent">{label}</h6>
            <ul className="grid gap-1.5 lg:grid-cols-2">
              {rows.map(([name, cost, effect, bonus]) => (
                <li key={name} className="min-w-0 space-y-1 rounded-control border border-line bg-surface p-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <CatalogArt name={name} isShop={isShop} />
                    <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-2">
                      <strong className="text-ink">{name}</strong>
                      {isShop && <span className="text-xs font-bold editorial-accent">{cost} Shop Coins</span>}
                    </div>
                  </div>
                  {!isShop && <p className="text-xs font-bold editorial-accent">Custo: {performanceCost(cost)}</p>}
                  <p className="text-xs">{effect}</p>
                  {bonus && <p className="text-xs"><strong>Após o show:</strong> {bonus}</p>}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!count && <p>Nenhum resultado com esses filtros.</p>}
        {!isShop && <p className="rounded-control border border-line bg-surface p-2.5 text-xs"><strong>Não são compras:</strong> Make Debut! aparece automaticamente e conta no repertório; GIRLS’ LEGEND U é a música de encerramento e não conta entre as 18.</p>}
        <a href={isShop ? SHOP_SOURCE : SONG_SOURCE} target="_blank" rel="noreferrer" className="text-xs underline editorial-accent">Dados Global: Uma Musume Hub</a>
      </div>
    </SectionDrawer>
  );
}
