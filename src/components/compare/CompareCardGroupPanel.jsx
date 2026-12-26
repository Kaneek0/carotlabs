import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, ChevronDown, Plus, X } from 'lucide-react';
import { SupportCardDropdown, SupportCardThumb, SupportTypeIcon } from '../GameVisuals';
import SectionDrawer from '../SectionDrawer';
import { Panel, Select } from '../ui';
import { formatUncapLabel, getSupportCardLevel } from '../gameVisualHelpers';
import {
  SUPPORT_STATS, REFERENCE_TRAININGS, compareSupportEffect, estimateReferenceTraining,
} from '../../engine/supportCardComparison';

const SIX = [0, 1, 2, 3, 4, 5];
const SLOT_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];
const ATTR_COLORS = {
  Speed: 'text-stat-speed-text',
  Stamina: 'text-stat-stamina-text',
  Power: 'text-stat-power-text',
  Guts: 'text-stat-guts-text',
  Wit: 'text-stat-wit-text',
  Friend: 'text-stat-friend-text',
  Group: 'text-stat-group-text',
};
const SECTION_ROWS = [
  {
    label: 'Bônus de suporte',
    rows: [
      ['Friendship Bonus', 'friendshipBonus', '%'],
      ['Training Effectiveness', 'trainingBonus', '%'],
      ['Mood Effect', 'moodEffect', '%'],
      ['Specialty Priority', 'specialtyRate'],
      ['Starting Bond', 'initialStatGauge'],
      ['Race Bonus', 'raceBonus', '%'],
      ['Fan Bonus', 'fanBonus', '%'],
      ['Hint Levels', 'hintLevelBonus'],
      ['Failure Protection', 'failureProtection', '%'],
      ['Energy Cost Reduction', 'energyCostReduction', '%'],
      ['Event Recovery', 'eventRecovery', '%'],
      ['Event Effectiveness', 'eventEffectiveness', '%'],
      ['Wit Friendship Recovery', 'witFriendshipRecovery'],
    ],
  },
  {
    label: 'Atributos iniciais da carreira',
    rows: SUPPORT_STATS.map((stat) => [stat, 'initialStats', '', stat]),
  },
  {
    label: 'Bônus de atributo no treino',
    rows: [
      ...SUPPORT_STATS.map((stat) => [stat, 'statBonus', '', stat]),
      ['Skill Pts', 'skillPointBonus'],
    ],
  },
];

const SHORT_LABELS = {
  Speed: 'Spd', Stamina: 'Sta', Power: 'Pow', Guts: 'Guts', Wit: 'Wit', Friend: 'Fr.', Group: 'Grp.',
  'Friendship Bonus': 'Friend. Bonus', 'Training Effectiveness': 'Train. Eff.',
  'Specialty Priority': 'Spec. Prio.', 'Failure Protection': 'Fail Prot.',
  'Energy Cost Reduction': 'Energy Cost', 'Event Effectiveness': 'Event Eff.',
  'Wit Friendship Recovery': 'Wit Recov.', 'Event Recovery': 'Event Recov.',
};

function StatLabel({ name, compactLabel = false }) {
  const short = compactLabel ? SHORT_LABELS[name] : null;
  return (
    <span className={`inline-flex items-center gap-1 ${ATTR_COLORS[name] ?? ''}`}>
      {ATTR_COLORS[name] && <SupportTypeIcon type={name} size="2xs" />}
      {short ? <><span className="compare-cards-label-full">{name}</span>
        <span className="compare-cards-label-short" aria-hidden="true">{short}</span></> : name}
    </span>
  );
}

function StatValue({ effect, suffix = '', includeUnique, showPlus }) {
  if (!effect) return <span className="text-ink-muted">—</span>;
  const { base, extra, total } = effect;
  const value = includeUnique ? total : base;
  const format = (n) => `${showPlus && n > 0 ? '+' : ''}${n}${suffix}`;
  return (
    <>
      <span className={value === 0 ? 'text-ink-muted' : 'font-bold text-ink'}>{format(value)}</span>
      {includeUnique && extra !== 0 && (
        <span className="block text-2xs font-semibold editorial-accent">
          {base}{suffix} {extra > 0 ? '+' : '−'} {Math.abs(extra)}{suffix} <span className="sr-only">Unique</span>
        </span>
      )}
    </>
  );
}

export default function CompareCardGroupPanel({
  repo, ownedCards, allMasterCards, compareCard1,
}) {
  const choose = (id) => id && repo.getSupportCard(id)
    ? { id, lb: ownedCards.find((c) => c.cardId === id)?.uncapLevel ?? 4 }
    : null;
  const [slots, setSlots] = useState(() => [choose(compareCard1), null, null, null, null, null]);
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
  const [unique, setUnique] = useState(true);
  const [train, setTrain] = useState('Speed');
  const [showAllBonuses, setShowAllBonuses] = useState(false);
  const [compact, setCompact] = useState(true);
  const change = (i, slot) => setSlots((prev) => prev.map((s, index) => index === i ? slot : s));

  const cards = slots.map((s) => {
    const card = s && repo.getSupportCard(s.id);
    return card ? { card, lb: s.lb, level: getSupportCardLevel(card.rarity, s.lb).level } : null;
  });
  const total = cards.filter(Boolean).length;
  const availableRows = SECTION_ROWS.map((s) => ({
    ...s,
    rows: s.rows.filter(([, key, , stat]) => showAllBonuses || key === 'initialStats' || cards.some((entry) => {
      if (!entry) return false;
      const { card, lb, level } = entry;
      const effect = compareSupportEffect(card, lb, level, key, stat);
      return unique ? effect.total !== 0 || effect.extra !== 0 : effect.base !== 0;
    })),
  }));
  const gains = cards.map((entry) => entry && estimateReferenceTraining(entry.card, entry.lb, entry.level, train, unique));
  const sticky = 'sticky left-0 z-20 w-28 sm:w-40 p-2 sm:px-3 text-left border-r border-line';
  const cell = 'min-w-28 w-28 p-2 text-center border-r border-line last:border-r-0 align-middle tabular-nums';

  return (
    <Panel accent="theme" className="min-w-0 space-y-4 p-3 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-lg font-display font-extrabold text-ink">
            <ArrowLeftRight className="w-4 h-4 editorial-icon" /> Comparar até 6 cartas
          </h3>
          <p className="text-xs text-ink-secondary">
            Selecione cartas do catálogo, ou compare a mesma carta em Limit Breaks diferentes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-ink-secondary" aria-live="polite">{total}/6 cartas</span>
          <button type="button" disabled={!total} onClick={() => { setSlots(SIX.map(() => null)); setPicker(null); }}
            className="px-2.5 py-1.5 rounded-control border border-line text-ink-secondary hover:border-line-strong disabled:opacity-50">
            Limpar tudo
          </button>
        </div>
      </header>

      {picker !== null && (
        <div ref={pickerRef} className="relative z-30 max-w-lg space-y-2 rounded-control border border-line bg-surface p-3">
          <div className="flex justify-between items-center">
            <strong className="text-sm text-ink">Selecionar carta {SLOT_LABELS[picker]}</strong>
            <button type="button" onClick={() => setPicker(null)} aria-label="Fechar seleção" className="p-1.5 rounded-control hover:bg-subsurface">
              <X className="w-4 h-4" />
            </button>
          </div>
          <SupportCardDropdown key={picker} value={slots[picker]?.id} emptyLabel="Buscar no catálogo"
            initiallyOpen ownedCards={ownedCards} allCards={allMasterCards} onChange={(id) => {
              change(picker, choose(id));
              setPicker(null);
            }} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <div role="group" aria-label="Bônus Unique" className="flex rounded-control border border-line bg-subsurface p-1 gap-1">
          {[false, true].map((mode) => (
            <button key={String(mode)} type="button" aria-pressed={unique === mode} onClick={() => setUnique(mode)}
              className={`theme-choice px-3 py-1.5 rounded-control border font-bold ${unique === mode ? 'bg-surface text-ink border-line-strong' : 'border-transparent text-ink-secondary'}`}>
              {mode ? 'Base + Unique' : 'Só base'}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-1.5 text-ink-secondary">
          <input type="checkbox" checked={showAllBonuses} onChange={(event) => setShowAllBonuses(event.target.checked)} />
          Mostrar bônus zerados
        </label>
        <p className="basis-full text-xs text-ink-secondary">
          Valores no nível máximo de cada LB. Uniques fixos entram ao desbloquear; efeitos condicionais não entram na soma.
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 md:hidden">
        <p className="text-xs text-ink-muted">{compact ? 'Seis cartas visíveis ao mesmo tempo.' : 'Deslize para ver as outras colunas.'}</p>
        <button type="button" aria-pressed={!compact} onClick={() => setCompact(!compact)}
          className="shrink-0 rounded-control border border-line px-2 py-1.5 text-2xs font-bold text-ink-secondary hover:border-line-strong">
          {compact ? 'Ampliar tabela' : 'Encaixar 6 cartas'}
        </button>
      </div>
      <div role="region" aria-label="Tabela comparativa com rolagem horizontal" tabIndex={0} data-compact={compact}
        className="compare-cards-table relative isolate max-w-full overflow-x-auto rounded-control border border-line bg-surface">
        <table className="w-full min-w-max border-separate border-spacing-0 text-xs">
          <caption className="sr-only">Bônus e atributos iniciais de até seis cartas</caption>
          <thead>
            <tr className="bg-subsurface">
              <th scope="col" className={`${sticky} bg-subsurface text-ink font-bold`}>Carta / LB</th>
              {cards.map((entry, i) => (
                <th scope="col" key={i} className={`${cell} align-top`}>
                  <div className="compare-cards-column relative isolate grid gap-1 justify-items-center">
                    <button type="button" onClick={() => setPicker(i)}
                      aria-label={entry ? `Trocar carta ${SLOT_LABELS[i]}` : `Adicionar carta ${SLOT_LABELS[i]}`} title={entry?.card.name}
                      className={`compare-cards-pick w-full min-h-16 px-1 py-1.5 rounded-control border flex flex-col items-center justify-center gap-1 hover:border-line-strong ${entry ? 'border-transparent' : 'border-dashed border-line text-ink-secondary'}`}>
                      {entry ? <>
                        <span className="compare-cards-thumb"><SupportCardThumb master={entry.card} size="sm" uncapLevel={entry.lb} /></span>
                        <span className="compare-cards-name text-2xs font-bold text-ink max-w-24 break-words">{entry.card.name}</span>
                        <span className="compare-cards-type text-xs font-extrabold" data-testid="comparison-card-type" title={entry.card.cardType === 'Wisdom' ? 'Wit' : entry.card.cardType}>
                          <StatLabel name={entry.card.cardType === 'Wisdom' ? 'Wit' : entry.card.cardType} compactLabel />
                        </span>
                      </> : <>
                        <Plus className="w-4 h-4" />
                        <span className="text-2xs font-bold"><span className="compare-cards-slot-word">Carta </span>{SLOT_LABELS[i]}</span>
                      </>}
                    </button>
                    {entry && <>
                      <button aria-label={`Remover carta ${SLOT_LABELS[i]}`} type="button"
                        onClick={() => { change(i, null); if (picker === i) setPicker(null); }}
                        className="compare-cards-remove absolute right-0 top-0 rounded-chip border border-line bg-surface p-1 text-ink-secondary hover:text-ink">
                        <X className="w-3 h-3" />
                      </button>
                      <span className="compare-cards-lb-wrap relative min-w-0 w-full">
                      <Select aria-label={`Limit Break da carta ${SLOT_LABELS[i]}`} className="compare-cards-lb w-full px-1 text-xs"
                        value={entry.lb} onChange={(event) => change(i, { ...slots[i], lb: Number(event.target.value) })}>
                        {[0, 1, 2, 3, 4].map((lb) => <option key={lb} value={lb}>{formatUncapLabel(lb)}</option>)}
                      </Select>
                      <ChevronDown className="compare-cards-lb-arrow" aria-hidden="true" />
                      </span>
                    </>}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          {availableRows.filter((group) => group.rows.length > 0).map(({ label, rows }) => (
            <tbody key={label}>
              <tr><th colSpan={7} scope="colgroup" className="bg-subsurface text-left px-3 py-2 border-y border-line text-xs font-extrabold text-ink">
                <span className="sticky left-2">{label}</span>
              </th></tr>
              {rows.map(([name, key, suffix, stat], i) => (
                <tr key={name} className={i % 2 ? 'bg-subsurface' : 'bg-surface'}>
                  <th scope="row" className={`${sticky} ${i % 2 ? 'bg-subsurface' : 'bg-surface'} text-ink-secondary font-semibold`}>
                    <StatLabel name={name} compactLabel />
                  </th>
                  {cards.map((entry, n) => (
                    <td className={cell} key={n}>
                      <StatValue effect={entry && compareSupportEffect(entry.card, entry.lb, entry.level, key, stat)}
                        suffix={suffix} includeUnique={unique} showPlus={Boolean(stat || key === 'skillPointBonus')} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
          <tbody>
            <tr><th colSpan={7} scope="colgroup" className="bg-subsurface text-left px-3 py-2 border-y border-line text-xs font-extrabold text-ink">
              <span className="sticky left-2">Prévia de treino · {train}</span>
            </th></tr>
            {Object.keys(REFERENCE_TRAININGS[train]).map((name, i) => (
              <tr key={name} className={i % 2 ? 'bg-subsurface' : 'bg-surface'}>
                <th scope="row" className={`${sticky} ${i % 2 ? 'bg-subsurface' : 'bg-surface'} text-ink-secondary font-semibold`}><StatLabel name={name} compactLabel /></th>
                {gains.map((g, n) => <td className={cell} key={n}>{g ? `+${g[name]}` : '—'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-xs" role="group" aria-label="Tipo de treino na prévia">
        {SUPPORT_STATS.map((stat) => (
          <button type="button" key={stat} aria-pressed={train === stat} onClick={() => setTrain(stat)}
            className={`theme-choice px-2.5 py-1.5 rounded-control border ${train === stat ? 'bg-subsurface border-line-strong text-ink font-bold' : 'border-line text-ink-secondary'}`}>
            <StatLabel name={stat} />
          </button>
        ))}
      </div>
      <SectionDrawer title="Como ler a prévia de treino" defaultOpen={false}>
        <p className="text-xs text-ink-secondary">
          Estimativa para comparar cada carta sozinha: URA Finale Global, treino Lv. 1, Mood Great,
          sem crescimento da Uma ou bônus de cenário. No treino do tipo da carta, assume Friendship
          Training disponível. Não soma as seis cartas como um deck nem aplica condições especiais.
        </p>
      </SectionDrawer>
    </Panel>
  );
}
