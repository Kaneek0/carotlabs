import AnimatedSelect from '../ui/AnimatedSelect';
import React, { useRef, useState } from 'react';
import { Zap, Search, Sparkles, Trophy } from 'lucide-react';
import { getRarityBadgeClass } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Button, Input, Panel, formatSkillRoleLabel } from '../ui';
import { tierStyle } from './compareStyles';
import GametoraSkillDetails from './GametoraSkillDetails';
import SkillDuelPicker from './SkillDuelPicker';
import CompareSkillGroupPanel from './CompareSkillGroupPanel';
import GameSkillIcon from '../visuals/GameSkillIcon';
import { findSkillIconId } from '../../engine/skills/skillIconCatalog';
import { buildSkillComparisonEntry } from '../../engine/skills/skillGroupComparison';

const SKILLS_PAGE_SIZE = 24;
const TIER_ORDER = ['SS', 'S+', 'S', 'A+', 'A', 'B'];

export default function MetaSkillsPanel({
  compareMetaSkills,
  ownedCardIdSet,
  allMasterCards,
  compareDistance,
  compareStyle,
  metaRarityFilter,
  setMetaRarityFilter,
  metaRoleFilter,
  setMetaRoleFilter,
  metaSkillSearch,
  setMetaSkillSearch,
  compareSkillA,
  setCompareSkillA,
  setCompareMode,
  viewMode = 'skills',
}) {
  const [visibleLimit, setVisibleLimit] = useState(SKILLS_PAGE_SIZE);
  const [onlyOwnedSources, setOnlyOwnedSources] = useState(false);
  const [comparisonMode, setComparisonMode] = useState('analysis');
  const [openedGroup, setOpenedGroup] = useState(false);
  const analyzerRef = useRef(null);

  const metaSkillsList = compareMetaSkills({
    allCards: allMasterCards,
    ownedCardIds: ownedCardIdSet,
    distance: compareDistance,
    style: compareStyle,
    rarityFilter: metaRarityFilter,
    roleFilter: metaRoleFilter,
  });

  const normalizedMetaSearch = metaSkillSearch.trim().toLowerCase();
  const filteredMetaSkills = metaSkillsList.filter((s) => {
    if (onlyOwnedSources && !(s.ownedSourcesCount > 0)) return false;
    if (!normalizedMetaSearch) return true;
    return (
      s.skillName.toLowerCase().includes(normalizedMetaSearch) ||
      s.role.toLowerCase().includes(normalizedMetaSearch) ||
      formatSkillRoleLabel(s.role).toLowerCase().includes(normalizedMetaSearch) ||
      (s.baseSkillName || '').toLowerCase().includes(normalizedMetaSearch) ||
      (s.evoUmas || []).some((uName) => uName.toLowerCase().includes(normalizedMetaSearch)) ||
      s.cards.some((c) => c.name.toLowerCase().includes(normalizedMetaSearch))
    );
  });

  const skillCatalog = viewMode === 'skills' ? compareMetaSkills({
    allCards: allMasterCards,
    ownedCardIds: ownedCardIdSet,
    distance: 'ALL',
    style: 'ALL',
    rarityFilter: 'ALL',
    roleFilter: 'ALL',
  }) : [];

  const catalogSkill = skillCatalog.find((skill) => skill.skillName === compareSkillA);
  const selected = catalogSkill
    ? buildSkillComparisonEntry(catalogSkill, compareDistance, compareStyle)
    : null;
  const inspectSkill = (skillName) => {
    setCompareSkillA(skillName);
    setComparisonMode('analysis');
    analyzerRef.current?.focus();
  };

  const renderFilterToolbar = () => (
    <div className="flex flex-wrap items-center gap-2 p-2 rounded-control bg-subsurface/60 border border-line">
      <div className="relative w-full sm:w-56">
        <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2 pointer-events-none" />
        <Input
          type="text"
          value={metaSkillSearch}
          onChange={(e) => {
            setMetaSkillSearch(e.target.value);
            setVisibleLimit(SKILLS_PAGE_SIZE);
          }}
          placeholder="Buscar skill, Uma ou carta..."
          className="w-full bg-surface pl-8 pr-3 py-1.5 text-xs"
        />
      </div>

      <button
        type="button"
        aria-pressed={onlyOwnedSources}
        onClick={() => {
          setOnlyOwnedSources((prev) => !prev);
          setVisibleLimit(SKILLS_PAGE_SIZE);
        }}
        className={`px-2.5 py-1.5 rounded-control text-2xs font-bold border transition-colors ${
          onlyOwnedSources
            ? 'bg-turf-solid text-turf-on border-turf shadow-paper'
            : 'bg-surface text-ink-secondary border-line hover:border-turf'
        }`}
      >
        Somente Minhas
      </button>

      {['ALL', 'EVOLVED', 'SSR', 'SR', 'R'].map((rar) => (
        <button
          key={rar}
          type="button"
          aria-pressed={metaRarityFilter === rar}
          onClick={() => {
            setMetaRarityFilter(rar);
            setVisibleLimit(SKILLS_PAGE_SIZE);
          }}
          className={`px-2.5 py-1.5 rounded-control text-2xs font-bold border transition-colors ${
            metaRarityFilter === rar
              ? rar === 'EVOLVED'
                ? 'bg-sakura-solid text-sakura-on border-sakura'
                : 'bg-sky-solid text-sky-on border-sky'
              : 'bg-surface text-ink-secondary border-line hover:border-line-strong'
          }`}
        >
          {rar === 'ALL'
            ? 'Todas Raridades'
            : rar === 'EVOLVED'
              ? 'Evolved (Pink)'
              : rar}
        </button>
      ))}

      <AnimatedSelect
        aria-label="Filtrar skills do meta por categoria"
        value={metaRoleFilter}
        onChange={(e) => {
          setMetaRoleFilter(e.target.value);
          setVisibleLimit(SKILLS_PAGE_SIZE);
        }}
        className="w-auto bg-surface px-2.5 py-1.5 text-2xs font-bold"
      >
        <option value="ALL">Todas Categorias</option>
        <option value="Velocidade">Velocidade (Speed)</option>
        <option value="Aceleração">Aceleração (Accel)</option>
        <option value="Recuperação">Recuperação (Recovery)</option>
        <option value="Largada / Posição">Largada / Posição</option>
        <option value="Passiva (Verde)">Passiva (Verde)</option>
        <option value="Tática / Debuff">Tática / Debuff</option>
      </AnimatedSelect>
    </div>
  );

  if (viewMode === 'tierlist') {
    const groupedByTier = TIER_ORDER.map((tier) => ({
      tier,
      items: filteredMetaSkills.filter((sk) => sk.tier === tier),
    })).filter((g) => g.items.length > 0);

    return (
      <div className="space-y-5">
        <Panel accent="gold" className="p-3.5 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-extrabold text-lg text-ink flex items-center gap-2">
                <Trophy className="w-4 h-4 text-gold-text shrink-0 editorial-icon" />
                <span>Tier List de Skills do Meta ({filteredMetaSkills.length})</span>
              </h3>
              <p className="text-xs text-ink-secondary">
                Classificação de SS até B ajustada à distância e estratégia selecionadas. Clique em
                Ver ficha para abrir a análise individual da skill.
              </p>
            </div>
          </div>

          {renderFilterToolbar()}

          {groupedByTier.length === 0 ? (
            <div className="text-center py-8 text-xs text-ink-muted">
              Nenhuma skill encontrada para os filtros selecionados.
            </div>
          ) : (
            <div className="space-y-4">
              {groupedByTier.map((group) => (
                <div
                  key={group.tier}
                  className="rounded-card border border-line bg-subsurface/50 overflow-hidden"
                >
                  <div className="px-3.5 py-2 border-b border-line bg-surface flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-black px-2.5 py-0.5 rounded-chip border theme-soft-pill ${tierStyle(
                          group.tier
                        )}`}
                      >
                        Tier {group.tier}
                      </span>
                      <span className="text-xs font-bold text-ink-secondary">
                        {group.tier === 'SS' || group.tier === 'S+'
                          ? 'Essenciais no Meta Global'
                          : group.tier === 'S'
                            ? 'Altíssima prioridade'
                            : group.tier === 'A+' || group.tier === 'A'
                              ? 'Ótimas opções / situacionais'
                              : 'Complementares'}
                      </span>
                    </div>
                    <span className="text-2xs font-mono font-bold text-ink-muted tabular-nums">
                      {group.items.length} {group.items.length === 1 ? 'skill' : 'skills'}
                    </span>
                  </div>

                  <div className="p-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {group.items.map((sk) => (
                      <div
                        key={sk.skillName}
                        className={`theme-guide-skill rounded-control p-2.5 space-y-1.5 flex flex-col justify-between ${
                          sk.isEvolved
                            ? 'uma-skill-evolved'
                            : sk.isGold
                              ? 'uma-skill-gold'
                              : 'uma-skill-normal'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <GameSkillIcon iconId={findSkillIconId(sk.skillName)} className="size-5" />
                              <span title={sk.skillName} className="text-xs font-extrabold leading-snug line-clamp-1">
                                {sk.skillName}
                              </span>
                            </div>
                            <span className="text-2xs font-mono font-black shrink-0 tabular-nums opacity-85">
                              {sk.metaScore} pts
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1 text-2xs">
                            <span className="px-1.5 py-0.5 rounded-chip bg-surface text-ink-secondary border border-line font-bold">
                              {formatSkillRoleLabel(sk.role)}
                            </span>
                            {sk.ownedSourcesCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-chip editorial-badge border font-bold">
                                Você tem ({sk.ownedSourcesCount})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-line/60">
                          <span className="text-2xs opacity-75 truncate">
                            {sk.distancesLabel} · {sk.stylesLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setCompareSkillA(sk.skillName);
                              setCompareMode?.('meta');
                            }}
                            className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-surface border border-line-strong text-sky hover:border-sky shrink-0 editorial-accent"
                          >
                            Ver ficha
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    );
  }

  const displayedSkills = filteredMetaSkills.slice(0, visibleLimit);
  const remainingSkills = Math.max(0, filteredMetaSkills.length - displayedSkills.length);

  return (
    <div className="space-y-6">
      <Panel accent="theme" className="p-3 sm:p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Visualização de skills">
          {[['analysis', 'Analisar skill'], ['group', 'Comparar até 6 skills']].map(([id, label]) => (
            <Button key={id} type="button" size="sm" variant="tertiary" className="theme-choice"
              aria-pressed={comparisonMode === id} onClick={() => {
                setComparisonMode(id);
                if (id === 'group') setOpenedGroup(true);
              }}>{label}</Button>
          ))}
        </div>
      </Panel>
      {openedGroup && <div hidden={comparisonMode !== 'group'}>
        <CompareSkillGroupPanel skills={skillCatalog} selectedSkillName={compareSkillA}
          distance={compareDistance} style={compareStyle} />
      </div>}
      <div hidden={comparisonMode !== 'analysis'} className="space-y-6">
      <Panel accent="theme" className="p-3 sm:p-5 space-y-4">
        <div ref={analyzerRef} tabIndex={-1} className="space-y-2 scroll-mt-36">
          <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <Zap className="size-4 editorial-icon" aria-hidden="true" /> Análise individual da skill
          </h3>
          <p className="text-xs text-ink-secondary">Escolha uma skill do catálogo para ver seus efeitos, condições e fontes.</p>
          <div className="max-w-xl">
            <SkillDuelPicker label="skill para analisar" value={compareSkillA} onChange={setCompareSkillA} skills={skillCatalog} />
          </div>
        </div>
        {selected ? <div className="min-w-0 rounded-card border border-line bg-subsurface p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className={`flex min-w-0 items-center gap-2 text-base font-black editorial-accent`}>
              <GameSkillIcon iconId={findSkillIconId(selected.skillName)} />
              <span className="break-words min-w-0">{selected.skillName}</span>
            </div>
            <span
              className={`text-xs font-black px-2 py-0.5 rounded-chip border shrink-0 theme-soft-pill ${tierStyle(
                selected.tier
              )}`}
            >
              {selected.compatible ? `${selected.tier} · ${selected.metaScore} pts` : 'Fora do filtro'}
            </span>
          </div>

          <GametoraSkillDetails
            skillName={selected.skillName}
            fallback={selected}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-2xs pt-2 border-t border-line">
            <div>
              <span className="text-ink-muted font-bold block">Categoria</span>
              <span className="font-bold text-ink">
                {formatSkillRoleLabel(selected.role)}
              </span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">Distâncias</span>
              <span className="font-bold text-ink">{selected.distancesLabel}</span>
            </div>
            <div>
              <span className="text-ink-muted font-bold block">Estratégias</span>
              <span className="font-bold text-ink">{selected.stylesLabel}</span>
            </div>
          </div>

          <div className="space-y-1 pt-2 border-t border-line">
            <div className="text-2xs font-bold text-ink-secondary uppercase">
              {selected.isEvolved
                ? 'Evolved Skill (Global) · Origem'
                : `Cartas que fornecem esta skill (${selected.cards.length})`}
            </div>
            {selected.isEvolved ? (
              <div className="space-y-1 text-2xs">
                <div className="font-bold text-sakura">
                  Evolved from: {selected.baseSkillName} · Uma(s):{' '}
                  {(selected.evoUmas || []).join(', ')}
                </div>
                {selected.evoConditions && (
                  <div className="text-ink-secondary">
                    Requisito: {selected.evoConditions}
                  </div>
                )}
              </div>
            ) : selected.cards.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {selected.cards.slice(0, 8).map((c) => (
                  <span
                    key={c.id}
                    className={`text-2xs px-1.5 py-0.5 rounded-chip font-bold ${getRarityBadgeClass(
                      c.rarity
                    )}`}
                  >
                    {c.name}
                  </span>
                ))}
                {selected.cards.length > 8 && (
                  <span className="text-2xs text-ink-secondary px-1 py-0.5">
                    +{selected.cards.length - 8} cartas
                  </span>
                )}
              </div>
            ) : (
              <div className="text-2xs text-gold-text font-semibold">
                Nenhuma carta fonte mapeada para esta skill.
              </div>
            )}
          </div>
        </div> : <p className="text-xs text-ink-secondary">Nenhuma ficha encontrada para esta seleção.</p>}
      </Panel>

      <SectionDrawer
        variant="panel"
        defaultOpen={true}
        title={`Enciclopédia de Skills — Fichas em PT-BR (${filteredMetaSkills.length})`}
        subtitle="Nomes originais do jogo com duração, efeitos numéricos, gatilhos, uso ideal e cenários em português"
        summary={`${filteredMetaSkills.length} skills`}
        accentClass="text-sky"
      >
        <div className="space-y-4">
          {renderFilterToolbar()}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {displayedSkills.map((sk, idx) => (
              <div
                key={sk.skillName}
                className={`theme-guide-skill rounded-card p-3.5 space-y-2.5 flex flex-col justify-between ${
                  sk.isEvolved
                    ? 'uma-skill-evolved'
                    : sk.isGold
                      ? 'uma-skill-gold'
                      : 'uma-skill-normal'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-2xs font-black opacity-60 shrink-0">#{idx + 1}</span>
                      <GameSkillIcon iconId={findSkillIconId(sk.skillName)} />
                      <span
                        title={sk.skillName}
                        className="text-sm font-extrabold line-clamp-2 leading-snug"
                      >
                        {sk.skillName}
                      </span>
                    </div>
                    <span
                      className={`text-2xs font-black px-2 py-0.5 rounded-chip border shrink-0 theme-soft-pill ${tierStyle(
                        sk.tier
                      )}`}
                    >
                      {sk.tier} · {sk.metaScore} pts
                    </span>
                  </div>

                  {sk.isEvolved && sk.baseSkillName && (
                    <div className="text-2xs font-extrabold uma-skill-evo-label flex items-center gap-1">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="line-clamp-2 break-words">Evolved from {sk.baseSkillName}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 text-2xs">
                    <span className="px-2 py-0.5 rounded-chip bg-surface text-ink-secondary border border-line font-bold">
                      {formatSkillRoleLabel(sk.role)}
                    </span>
                    {sk.isEvolved && (
                      <span className="px-2 py-0.5 rounded-chip bg-sakura-solid text-sakura-on font-bold">
                        Evolved (Pink)
                      </span>
                    )}
                    {sk.rarityCounts.SSR > 0 && (
                      <span className="px-2 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid font-bold">
                        SSR: {sk.rarityCounts.SSR}
                      </span>
                    )}
                    {sk.rarityCounts.SR > 0 && (
                      <span className="px-2 py-0.5 rounded-chip bg-sky-bg text-sky border border-sky font-bold">
                        SR: {sk.rarityCounts.SR}
                      </span>
                    )}
                    {sk.rarityCounts.R > 0 && (
                      <span className="px-2 py-0.5 rounded-chip bg-surface text-ink-secondary border border-line font-bold">
                        R: {sk.rarityCounts.R}
                      </span>
                    )}
                    {sk.ownedSourcesCount > 0 && (
                      <span className="px-2 py-0.5 rounded-chip editorial-badge border font-bold">
                        Você tem ({sk.ownedSourcesCount})
                      </span>
                    )}
                  </div>

                  <GametoraSkillDetails skillName={sk.skillName} fallback={sk} />
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                  <span className="text-2xs opacity-75 line-clamp-2 break-words min-w-0">
                    {sk.isEvolved && sk.evoUmas?.length > 0
                      ? `Uma: ${sk.evoUmas.join(', ')}`
                      : sk.cards.length > 0
                        ? `Ex: ${sk.cards
                            .slice(0, 2)
                            .map((c) => c.name)
                            .join(', ')}`
                        : 'Obtida via Evento SSR / Awakening'}
                  </span>
                  <button
                    type="button"
                    onClick={() => inspectSkill(sk.skillName)}
                    aria-label={"Ver ficha de " + sk.skillName}
                    className="shrink-0 rounded-chip border border-line-strong bg-surface px-2 py-0.5 text-2xs font-bold editorial-accent"
                  >
                    Ver ficha
                  </button>
                </div>
              </div>
            ))}
          </div>

          {remainingSkills > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
              <span className="text-xs font-semibold text-ink-secondary tabular-nums">
                Exibindo {displayedSkills.length} de {filteredMetaSkills.length} skills
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => setVisibleLimit((prev) => prev + SKILLS_PAGE_SIZE)}
                >
                  Mostrar +{Math.min(SKILLS_PAGE_SIZE, remainingSkills)} skills
                </Button>
                <Button
                  type="button"
                  variant="tertiary"
                  size="xs"
                  onClick={() => setVisibleLimit(filteredMetaSkills.length)}
                >
                  Mostrar todas ({filteredMetaSkills.length})
                </Button>
              </div>
            </div>
          )}
        </div>
      </SectionDrawer>
      </div>
    </div>
  );
}

