import React from 'react';
import { GitFork } from 'lucide-react';
import { UmaAvatar } from './GameVisuals';
import GameSkillIcon from './visuals/GameSkillIcon';
import { RACE_SKILLS } from '../engine/umalatorRace';
import { findSkillIconId } from '../engine/skills/skillIconCatalog';
import { getPiscesInheritance, PISCES_BLUE_STAR_TARGET, PISCES_INHERITANCE_SOURCE } from '../data/championsPiscesInheritance';

const tones = {
  blue: 'border-sky/40 bg-sky-bg text-sky',
  pink: 'border-sakura/40 bg-sakura-bg text-sakura',
  green: 'border-stat-friend-text/40 bg-stat-friend-bg text-stat-friend-text',
  white: 'border-line bg-surface text-ink',
};

function SparkLabel({ tone, children, stars }) {
  return <span className={'inline-flex max-w-full flex-wrap items-baseline gap-x-1.5 gap-y-0.5 rounded-chip border px-1.5 py-0.5 text-xs font-bold ' + tones[tone]}>
    <span className="min-w-0 break-words">{children}</span>
    {stars && <span className="min-w-0 break-words" data-testid="cm-spark-stars">{stars}</span>}
  </span>;
}

function BlueStarMix({ entries }) {
  return <ul className="flex flex-wrap gap-1" aria-label="Estrelas por atributo">
    {entries.map(([stat, stars]) => <li key={stat}>
      <SparkLabel tone="blue">{stars}★ {stat}</SparkLabel>
    </li>)}
  </ul>;
}

export default function ChampionsInheritancePlan({ style, uma, catalog = [] }) {
  if (!uma) return null;
  const plan = getPiscesInheritance(style, uma.id);
  if (!plan) return null;
  const parents = plan.parents.map((pick) => ({
    ...pick, parent: catalog.find((entry) => entry.id === pick.umaId), skill: RACE_SKILLS.get(pick.skillId),
  })).filter(({ parent, skill }) => parent && skill);
  return <section className="min-w-0 space-y-2 rounded-control border border-line bg-surface p-2.5"
    aria-label={'Parents e Sparks de ' + uma.name} data-testid="cm-inheritance-plan">
    <h5 className="flex items-center gap-1.5 font-extrabold text-ink">
      <GitFork className="editorial-icon size-4 shrink-0" aria-hidden="true" /> Parents e Sparks
    </h5>
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11.5rem),1fr))] gap-2">
      <div className="min-w-0 space-y-1">
        <dt><SparkLabel tone="blue">Azul · atributos</SparkLabel></dt>
        <dd className="space-y-1.5 text-xs leading-relaxed text-ink-secondary" data-testid="cm-blue-star-target">
          <p className="font-bold text-ink">{PISCES_BLUE_STAR_TARGET}★ no total · até 9★ por lado</p>
          <BlueStarMix entries={plan.blueStars.target} />
          <div className="flex flex-wrap items-center gap-1">
            <strong className="text-ink">Alternativa:</strong><BlueStarMix entries={plan.blueStars.alternate} />
          </div>
        </dd>
      </div>
      <div className="min-w-0 space-y-1">
        <dt><SparkLabel tone="pink" stars={style === 'debuff' ? undefined : '3★ Medium por Parent'}>Rosa · aptidão</SparkLabel></dt>
        <dd className="text-xs leading-relaxed text-ink-secondary">{style === 'debuff' ? 'Medium A + Late Surger A.' : 'Medium A para correr; tente Medium S na Inspiração.'}</dd>
      </div>
      <div className="min-w-0 space-y-1 col-span-full">
        <dt><SparkLabel tone="green">Verde · Unique herdada</SparkLabel></dt>
        <dd>
          {parents.length ? <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-1 pt-0.5">
            {parents.map(({ parent, skill, why, reason },index) => (
              <li key={parent.id} className={'flex min-w-0 items-center gap-1.5 rounded-control border p-1.5 '+(index===0?'border-[var(--theme-accent)] bg-surface':'border-line bg-subsurface')}>
                <UmaAvatar master={parent} size="sm" />
                <div className="min-w-0 flex-1 space-y-0.5 text-xs leading-relaxed text-ink-secondary">
                  <p className={'text-xs font-bold '+(index===0?'editorial-accent':'text-ink-muted')}>{index===0?'Herança prioritária':'Alternativa'}</p><p className="break-words"><strong className="text-ink">{parent.name}</strong> · {parent.title}</p>
                  <p className="inline-flex min-w-0 items-center gap-1.5 rounded-chip border border-stat-friend-text/40 bg-stat-friend-bg px-1.5 py-0.5 font-extrabold text-stat-friend-text">
                    {skill.iconId && <GameSkillIcon iconId={skill.iconId} className="size-5 shrink-0" />}{skill.name}
                  </p><p>{why||reason}</p>
                </div>
              </li>
            ))}
          </ul> : <p className="text-xs text-ink-secondary">Nenhuma Unique herdada é obrigatória. Use dois Parents com boa afinidade, Blue Sparks úteis e os hints abaixo.</p>}
          {parents.length > 0 && <p className="pt-1 text-xs text-ink-secondary"><strong className="text-ink">Uma do Parent: 3★+</strong> para gerar a Unique herdável.</p>}
        </dd>
      </div>
      <div className="min-w-0 space-y-1 col-span-full">
        <dt><SparkLabel tone="white" stars="2–3★ se possível">Branco · hints de skills</SparkLabel></dt>
        <dd>
          <ul className="flex flex-wrap gap-1.5 pt-0.5" aria-label="Hints brancos recomendados">
            {plan.white.map((name) => {
              const iconId = findSkillIconId(name);
              return <li key={name} className="inline-flex max-w-full items-center gap-1.5 rounded-chip border border-line bg-subsurface px-2 py-1 text-xs font-bold text-ink">
                {iconId && <GameSkillIcon iconId={iconId} className="size-4 shrink-0" />}<span className="break-words">{name}</span>
              </li>;
            })}
          </ul>
        </dd>
      </div>
    </dl>
    <details className="border-t border-line pt-1.5">
      <summary className="cursor-pointer text-xs font-extrabold editorial-accent">Ver detalhes da linhagem</summary>
      <div className="space-y-1.5 pt-1.5 text-xs leading-relaxed text-ink-secondary">
        <p><strong className="text-ink">Azul:</strong> {plan.blue} <strong className="text-ink">Quando trocar:</strong> {plan.blueStars.when}</p>
        <p><strong className="text-ink">Rosa:</strong> {plan.pink}</p>
        {parents.length > 0 && <ul className="space-y-1">
          {parents.map(({ parent, skill, note }) => <li key={parent.id}><strong className="text-ink">{skill.name}:</strong> {note}</li>)}
        </ul>}
        {plan.note && <p><strong className="text-ink">Para esta Uma:</strong> {plan.note}</p>}
        <p>O hint certo com 1★ ainda é útil. Hints brancos só podem vir nas Inspirações, sem garantia.</p>
        <p>Os totais somam dois Parents e quatro avós e são metas, não requisitos. Entre linhagens parecidas, compare afinidade.{' '}
          <a className="editorial-accent underline" href={PISCES_INHERITANCE_SOURCE} target="_blank" rel="noreferrer">Referência da Pisces Cup</a>
        </p>
      </div>
    </details>
  </section>;
}
