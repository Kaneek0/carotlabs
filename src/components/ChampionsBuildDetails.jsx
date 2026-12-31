import AnimatedSelect from './ui/AnimatedSelect';
import React, { useId, useState } from 'react';
import { Layers, Zap } from 'lucide-react';
import { Button, Panel } from './ui';
import CmEssentialPlan from './CmEssentialPlan';
import { createCmRacePreset } from '../engine/cmRacePreset';
import { SupportCardThumb } from './GameVisuals';
import { getSupportCardLevel } from './gameVisualHelpers';
import { RACE_SKILLS, raceSkillLabel } from '../engine/umalatorRace';
import { raceSkillTone } from '../engine/raceSkillPresentation';
import { describeCardSynergy, describeDeckSynergy, synergyToneClass } from '../engine/synergyPresentation';
import { getCmDeckPreview } from '../engine/cmDeckPreview';
import { PISCES_CARD_REASONS, PISCES_DECKS } from '../data/championsPiscesRecipes';
import { PISCES_DEBUFF_PRESETS, PISCES_DEBUFF_TARGETS, PISCES_TRACK_PASSIVES, PISCES_TRACK_SKILLS } from '../data/championsPiscesSkillGuide';

const toneStyle = {
  gray: 'race-skill-gray',
  gold: 'border-gold-text/40 bg-gold-bg text-gold-text',
  evolved: 'border-sakura/40 bg-sakura-bg text-sakura',
  recovery: 'border-sky/40 bg-sky-bg text-sky',
  passive: 'border-stat-wit-text/40 bg-stat-wit-bg text-stat-wit-text',
  unique: 'border-stat-group-text/40 bg-stat-group-bg text-stat-group-text',
  inherited: 'border-stat-friend-text/40 bg-stat-friend-bg text-stat-friend-text',
};
const statusMeta = {
  owned: ['No inventário','text-turf bg-turf-bg border-turf/40 editorial-badge'],
  loan: ['Empréstimo sugerido','text-sky bg-sky-bg border-sky/40'],
  missing: ['Falta no inventário','text-sakura bg-sakura-bg border-sakura/40'],
  empty: ['Sem opção compatível','text-ink-secondary bg-raised border-line'],
};
const statLabel = (type) => type === 'Wisdom' ? 'Wit' : type;

export function CmSkillsNotes({ list = [], priority = false }) {
  if (!list.length) return null;
  return <ul className="space-y-2">
    {list.map(({ id, role, source, why }) => {
      const skill = RACE_SKILLS.get(id);
      if (!skill) return null;
      const tone = raceSkillTone(skill);
      return <li key={id} className={'flex items-start gap-2.5 rounded-control bg-surface border p-2.5 ' + (priority ? 'border-[var(--theme-accent)]' : 'border-line')}>
        <span className={'mt-0.5 inline-flex items-center justify-center shrink-0 size-8 rounded-chip border ' + toneStyle[tone]}>
          {skill.iconId ? <img alt="" loading="lazy" decoding="async" className="size-full object-contain"
              src={import.meta.env.BASE_URL + 'vendor/umalator/skill-icons/utx_ico_skill_' + skill.iconId + '.png'} /> :
            <Zap className="size-4" aria-hidden="true" />}
        </span>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-extrabold text-ink break-words">{skill.name}</p>
            <span className={'text-xs font-bold rounded-chip border px-1.5 py-0.5 ' + toneStyle[tone]}>{raceSkillLabel(skill)}</span>
            {skill.effect && ['gold','evolved'].includes(skill.kind) && <span className={'text-xs font-bold rounded-chip border px-1.5 py-0.5 ' + toneStyle[skill.effect]}>{skill.effect === 'recovery' ? 'Recovery' : 'Passiva'}</span>}
          </div>
          <p className="text-xs text-ink-secondary"><strong className="text-ink">{role}</strong> · {source}</p>
          <p className="text-sm text-ink-secondary">{why}</p>
        </div>
      </li>;
    })}
  </ul>;
}

export function CmTrackSkills({ style }) {
  const guide = PISCES_TRACK_SKILLS[style];
  if (!guide) return null;
  const visible = guide.alternatives.slice(0, 3);
  const more = guide.alternatives.slice(3);
  return <Panel as="section" variant="subpanel" className="space-y-4 p-3 sm:p-4" aria-label="Skills que encaixam na pista">
    <div className="space-y-1">
      <h4 className="flex items-center gap-2 text-base font-extrabold text-ink"><Zap className="editorial-icon size-4 text-[var(--theme-accent)]" aria-hidden="true" /> Skills que encaixam na pista</h4>
      <p className="text-sm text-ink-secondary">Comece pelo plano do seu estilo. As alternativas servem para ajustar a build, não para comprar todas. Confira a variante, a fonte e a condição de cada skill.</p>
    </div>
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="space-y-2"><h5 className="text-sm font-extrabold text-[var(--theme-accent)]">Prioridades do estilo</h5>
        <CmSkillsNotes list={guide.priority} priority />
      </div>
      <div className="space-y-2"><h5 className="text-sm font-extrabold text-ink">Alternativas para ajustar a build</h5>
        <CmSkillsNotes list={visible} />
      </div>
    </div>
    {more.length > 0 && <details className="rounded-control border border-line bg-surface p-2.5">
      <summary className="cursor-pointer text-sm font-bold text-[var(--theme-accent)]">Ver mais opções para este estilo ({more.length})</summary>
      <div className="pt-2"><CmSkillsNotes list={more} /></div>
    </details>}
    <details className="rounded-control border border-line bg-surface p-2.5">
      <summary className="cursor-pointer text-sm font-bold text-[var(--theme-accent)]">Passivas que combinam com Nakayama ({PISCES_TRACK_PASSIVES.length})</summary>
      <div className="pt-2"><CmSkillsNotes list={PISCES_TRACK_PASSIVES} /></div>
    </details>
  </Panel>;
}

export function CmDebuffSkillPlan({ umaId, list = [] }) {
  const plan = PISCES_DEBUFF_PRESETS[umaId];
  if (!plan) return null;
  const primary = list.filter(({ id }) => plan.primaryIds.includes(id));
  const support = list.filter(({ id }) => !plan.primaryIds.includes(id));
  return <section className="space-y-2" aria-label={"Skills de debuff · " + plan.focus}>
    <h5 className="text-sm font-extrabold text-[var(--theme-accent)]">Skills prioritárias · {plan.focus}</h5>
    <CmSkillsNotes list={primary} priority />
    {!!plan.budget.length && <details className="rounded-control border border-line bg-surface p-2.5">
      <summary className="cursor-pointer text-xs font-bold text-[var(--theme-accent)]">Versões brancas, se faltar SP ({plan.budget.length})</summary>
      <div className="pt-2"><CmSkillsNotes list={plan.budget} /></div>
    </details>}
    {!!support.length && <details className="rounded-control border border-line bg-surface p-2.5">
      <summary className="cursor-pointer text-xs font-bold text-ink-secondary">Apoio para a sua Uma · não são debuffs ({support.length})</summary>
      <div className="pt-2"><CmSkillsNotes list={support} /></div>
    </details>}
  </section>;
}

export function CmDebuffTargetSkills() {
  const [selected, setSelected] = useState(0);
  const target = PISCES_DEBUFF_TARGETS[selected];
  return <Panel as="section" variant="subpanel" className="space-y-2.5 p-3" aria-label="Debuffs por estilo adversário">
    <h5 className="font-extrabold text-ink">Debuffs por estilo adversário</h5>
    <p className="text-sm text-ink-secondary">Compare os efeitos contra o estilo que espera enfrentar. São opções extras; não entram automaticamente no teste de corrida.</p>
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Estilo adversário">
      {PISCES_DEBUFF_TARGETS.map(({ label }, index) => <Button size="xs" key={label} variant="tertiary" aria-pressed={selected === index}
        onClick={() => setSelected(index)}>{label}</Button>)}
    </div>
    <div aria-live="polite"><CmSkillsNotes list={target.skills} /></div>
  </Panel>;
}

function DeckCardRow({ row, context, mode }) {
  const [label,color] = statusMeta[row.status];
  const fit = row.card ? describeCardSynergy({ cardId: row.card.id, master: row.card,
    uncapLevel: mode === 'reference' || !row.owned ? 4 : row.owned.uncapLevel }, context) : null;
  return <li className="rounded-control border border-line bg-subsurface p-2.5 space-y-2">
    <div className="flex items-start gap-2.5">
      {row.card && <span className="shrink-0"><SupportCardThumb key={row.card.id} master={row.card} size="xs"
        uncapLevel={row.owned?.uncapLevel} cardLevel={row.owned ? getSupportCardLevel(row.card.rarity, row.owned.uncapLevel, row.owned.cardLevel) : undefined} /></span>}
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-bold text-ink-muted">{row.label}</p>
        {row.card && <>
          <p className="text-sm font-extrabold text-ink">{row.card.name} <span className="font-normal text-ink-secondary">· {statLabel(row.card.cardType)}</span></p>
          <p className="text-xs text-ink-secondary">{row.card.title}{row.owned ? ' · Nv. ' + getSupportCardLevel(row.card.rarity, row.owned.uncapLevel, row.owned.cardLevel) : ''}</p>
        </>}
        <p className={'inline-block rounded-chip border px-1.5 py-0.5 text-xs font-bold ' + color}>{label}</p>
      </div>
    </div>
    {fit && <div className="text-xs space-y-0.5">
      <span className={'font-extrabold ' + synergyToneClass(fit.tone)}>Sinergia {fit.label.toLowerCase()}</span>
      {(mode === 'reference' || !row.owned) && <span className="text-ink-muted"> · avaliação MLB</span>}
      <p className="text-ink-secondary">{fit.reason}</p>
    </div>}
    {row.card && <p className="text-xs text-ink-secondary">{PISCES_CARD_REASONS[row.card.id]}</p>}
    {row.alternatives.length > 0 && <details className="text-xs text-ink-secondary">
      <summary className="cursor-pointer font-bold text-turf editorial-accent">Alternativas para este slot ({row.alternatives.length})</summary>
      <ul className="space-y-1 pt-1">
        {row.alternatives.map(({ card, owned }) => <li key={card.id}><strong className="text-ink">{card.name}</strong> · {statLabel(card.cardType)}{owned ? ' · No inventário' : ''}
          <p>{PISCES_CARD_REASONS[card.id]}</p></li>)}
      </ul>
    </details>}
  </li>;
}

export function CmDeckRecipes({ repo, edition, style, uma, eligibleUmas, onPickUma, cards, ownedCards, ownedUmas=[], ownedParents=[], onUseBuild }) {
  const [recipeIndex, setRecipeIndex] = useState(0);
  const [mode, setMode] = useState('inventory');
  const recipes = PISCES_DECKS[style];
  const id = useId();
  if (!recipes?.length) return null;
  const recipe = recipes[recipeIndex] || recipes[0];
  const preview = getCmDeckPreview(recipe, cards, ownedCards, uma, mode);
  const context = { repo, uma, scenarioId: 'scenario_grandmasters', distance: edition?.distance || 'Long',
    style: style === 'debuff' ? 'LateBloomer' : style === 'Runaway' ? 'FrontRunner' : style, surface: edition?.surface || 'Turf', goalMode: 'champions_meeting',
    role: style === 'debuff' ? 'debuff' : 'racer' };
  const selected = preview.rows.filter(row=>row.card && (mode === 'reference' || ['owned','loan'].includes(row.status)))
    .map(row=>({cardId:row.card.id, master:row.card, uncapLevel:mode === 'reference' || !row.owned ? 4 : row.owned.uncapLevel}));
  const deckFit = describeDeckSynergy({cards:selected},context);
  return <Panel as="section" accent="scenario" className="space-y-3 p-3 sm:p-4" aria-label="Decks de suporte para a Pisces Cup">
    <div>
      <h4 className="flex items-center gap-2 font-extrabold text-ink"><Layers className="editorial-icon size-4 text-scn-accent" aria-hidden="true" /> Decks de suporte</h4>
      <p className="text-sm text-ink-secondary">Receitas de seis slots para Grand Masters. Cada deck separa cartas próprias, um empréstimo e o que ainda falta.</p>
    </div>
    <label htmlFor={id} className="block text-sm font-bold text-ink">Uma treinando</label>
      <AnimatedSelect id={id} className="w-full" value={uma?.id || ''} onChange={(event) => onPickUma(event.target.value)}>
        {eligibleUmas.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {entry.title}</option>)}
      </AnimatedSelect>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Modelo de deck">
      {recipes.map(({ title }, index) => <Button key={title} size="sm" variant="tertiary" className="theme-choice"
        aria-pressed={recipeIndex === index} onClick={() => setRecipeIndex(index)}>{title}</Button>)}
    </div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Base do deck">
      <Button size="xs" variant="tertiary" className="theme-choice" aria-pressed={mode === 'inventory'} onClick={() => setMode('inventory')}>Adaptar ao meu inventário</Button>
      <Button size="xs" variant="tertiary" className="theme-choice" aria-pressed={mode === 'reference'} onClick={() => setMode('reference')}>Referência sem inventário</Button>
    </div>
    <p className="text-sm text-ink-secondary">{recipe.note}</p>
    <div className="text-xs text-ink-secondary" data-testid="cm-deck-synergy">
      <span className={'font-extrabold ' + synergyToneClass(deckFit.tone)}>Sinergia {deckFit.label.toLowerCase()}</span> · {deckFit.reason}
      {mode === 'reference' && ' · referência em MLB'}
    </div>
    <p className="text-sm text-ink-secondary" aria-live="polite"><strong className="text-ink">{preview.ownedCount}/6 no inventário</strong> · {preview.loanCount} empréstimo sugerido · faltam {preview.missingCount} além do empréstimo.
      {preview.missingCount > 0 && ' Ainda não fecha com um empréstimo.'}</p>
    {uma && <p className="text-xs text-ink-muted">Cartas da mesma personagem de {uma.name} são excluídas, assim como duplicatas no mesmo deck. Alternativas não garantem as mesmas skills; confira a fonte e o nível.</p>}
    {uma && onUseBuild && <Button size="sm" variant="tertiary" onClick={()=>{const raceStyle=style==='debuff'?'LateBloomer':style; const role=style==='debuff'?'debuff':'race'; onUseBuild(uma.id,raceStyle,role,createCmRacePreset({repo,edition,uma,style:raceStyle,role,build:{cards:selected,reference:mode==='reference'},ownedUmas,ownedCards,ownedParents}));}}>Testar esta build</Button>}
    <ol data-testid="pisces-deck-card-grid" className="grid items-start gap-2 sm:grid-cols-2">{preview.rows.map((row,index) => <DeckCardRow key={index} row={row} mode={mode} context={{...context,deckCards:selected}} />)}</ol>
    {style!=='debuff' && uma && <CmEssentialPlan repo={repo} edition={edition} style={style} uma={uma} ownedUmas={ownedUmas} ownedCards={ownedCards} ownedParents={ownedParents} deckCards={selected}/>}
  </Panel>;
}
