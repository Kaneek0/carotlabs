import React, { useMemo } from 'react';
import { Dna } from 'lucide-react';
import ParentSparkPicker from './ParentSparkPicker';
import { Panel, ChoiceGroup, Button } from '../ui';
import { cardConflictsWithUsedChars, getUmaCharacterKey } from '../../engine/cardScoring';
import { normalizeParentStat, PARENT_SOURCES, parentTargetStats, PARENT_DISTANCES, PARENT_STYLES, buildParentSkillCatalog, parentCardSources, parentUmaSources, rankParentSkillRecommendations, rankParentInheritanceOptions } from '../../engine/parentTraining';

export default function ParentTrainingPanel({ buildParams, setBuildParams, setSelectedDeckIndex, targetMaster, effectiveInstance, scenario, repo, parentGoal, displayedDeck, ownedCards }) {
  const catalog = useMemo(() => buildParentSkillCatalog(repo.getAllSupportCards().filter(card => !cardConflictsWithUsedChars(card, new Set([getUmaCharacterKey(targetMaster)]))), targetMaster, effectiveInstance, parentGoal), [repo, targetMaster, effectiveInstance, parentGoal]);
  const recommended = useMemo(() => rankParentSkillRecommendations(catalog, parentGoal), [catalog, parentGoal]);
  const recommendedByKey = new Map(recommended.map((skill,index)=>[skill.key,{...skill,rank:index+1}]));
  const chosen = catalog.filter(skill => parentGoal.skills.includes(skill.key));
  const bestDistances = new Set(rankParentInheritanceOptions(targetMaster,effectiveInstance,parentGoal,'distance').filter(option=>option.recommended).map(option=>option.value));
  const bestStyles = new Set(rankParentInheritanceOptions(targetMaster,effectiveInstance,parentGoal,'style').filter(option=>option.recommended).map(option=>option.value));
  const bestSurfaces = new Set(rankParentInheritanceOptions(targetMaster,effectiveInstance,parentGoal,'surface').filter(option=>option.recommended).map(option=>option.value));
  const actualIds = new Set(displayedDeck.map(card => card.cardId));
  const ownedIds = new Set(ownedCards.map(card => card.cardId));
  const actualSources = [...displayedDeck.flatMap(card => parentCardSources(repo.getSupportCard(card.cardId))), ...parentUmaSources(targetMaster, effectiveInstance).filter(s => s.available)];
  const coverage = chosen.filter(skill => actualSources.some(s => s.key === skill.key)).length;
  const update = (key, value) => { setBuildParams(prev => ({ ...prev, [key]: value })); setSelectedDeckIndex(0); };
  const toggle = key => update('parentSkillGoals', parentGoal.skills.includes(key) ? parentGoal.skills.filter(s => s !== key) : [...parentGoal.skills, key].slice(0,8));
  const stat = normalizeParentStat(buildParams.parentFocusStat);
  const label = stat === 'Wisdom' ? 'Wit' : stat;
  const pinkType = buildParams.parentPinkType || 'distance';
  const pinkLabel = pinkType === 'style' ? PARENT_STYLES.find(style=>style.value===parentGoal.style)?.label : pinkType === 'surface' ? parentGoal.surface : parentGoal.distance;
  const rank = (pinkType === 'style' ? targetMaster?.styleAptitude?.[parentGoal.style] : pinkType === 'surface' ? targetMaster?.surfaceAptitude?.[parentGoal.surface] : targetMaster?.distanceAptitude?.[parentGoal.distance]) || 'G';
  const targets = parentTargetStats(scenario, buildParams.distance, stat);
  return (
    <Panel accent="scenario" className="p-3 sm:p-5 space-y-3">
      <h3 className="flex items-center gap-2 font-extrabold text-ink"><Dna className="size-4 editorial-icon" /> Plano de criação de Parents</h3>
      <p className="text-xs text-ink-secondary">A Uma em treino será o Parent da próxima Career. As metas abaixo são recomendações de planejamento, não uma garantia de Sparks ou vitória.</p>
      <div className="bg-subsurface border border-line rounded-control p-3 space-y-3">
        <div><h4 className="text-sm font-extrabold text-ink">Para qual build será este Parent?</h4><p className="text-xs text-ink-secondary">Esta escolha direciona as habilidades herdáveis. A distância e estratégia da Career permanecem independentes no painel de configuração.</p></div>
        <ChoiceGroup label="Distância de herança" columns={2} value={parentGoal.distance} onChange={v => update('parentDistance', v)} options={PARENT_DISTANCES.map(value => ({ value,label:value,grade:targetMaster?.distanceAptitude?.[value] || 'G',recommended:bestDistances.has(value) }))} />
        <ChoiceGroup label="Estratégia de herança" columns={2} value={parentGoal.style} onChange={v => update('parentStyle', v)} options={PARENT_STYLES.map(option => ({...option, grade:targetMaster?.styleAptitude?.[option.value] || 'G',recommended:bestStyles.has(option.value)}))} />
        <p className="text-2xs text-ink-secondary"><span className="editorial-accent">★</span> Melhor perfil estimado entre aptidões A/S, considerando as skills disponíveis e a Unique herdável onde há referência. A pista exata pode mudar a utilidade. Turf e Dirt recebem estrela se a aptidão for A/S, inclusive simultaneamente.</p>
        <ChoiceGroup label="Superfície da futura Uma" columns={2} value={parentGoal.surface} onChange={v => update('parentSurface',v)} options={['Turf','Dirt'].map(value=>({value,label:value,grade:targetMaster?.surfaceAptitude?.[value] || 'G',recommended:bestSurfaces.has(value)}))} />
        <ChoiceGroup label="Pink Spark desejado" columns={3} value={pinkType} onChange={value=>update('parentPinkType',value)} options={[{value:'distance',label:'Distância'},{value:'style',label:'Estratégia'},{value:'surface',label:'Pista'}]} />
        <div className="rounded-control border border-line bg-surface p-2.5 text-xs text-ink-secondary">
          <strong className="text-ink">Alvo Pink: {pinkLabel} · Aptidão {rank}</strong>
          {' '}{['A','S'].includes(rank) ? 'Elegível se continuar em A/S ao fim da Career. A escolha do Spark é RNG.' : 'Eleve a aptidão para A/S durante a Career com a herança apropriada; atualmente não é elegível.'}
        </div>
        <div className="border-t border-line pt-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-extrabold text-ink">White Sparks desejados</h4><span className="text-xs text-ink-secondary">{chosen.length}/8 selecionados · {coverage}/{chosen.length} com fonte na build</span></div>
          <p className="text-xs text-ink-secondary">Abra o catálogo para escolher as famílias de skills. As melhores para o perfil escolhido aparecem primeiro. A geração e herança continuam sujeitas a RNG.</p>
          <div className="flex flex-wrap items-center gap-2"><ParentSparkPicker catalog={catalog} recommended={recommended} selected={parentGoal.skills} ownedIds={ownedIds} label={parentGoal.distance+' · '+PARENT_STYLES.find(s=>s.value===parentGoal.style)?.label} onApply={keys=>update('parentSkillGoals',keys)} />
            <Button size="xs" variant="tertiary" disabled={!parentGoal.skills.length} onClick={()=>update('parentSkillGoals',[])}>Remover todas</Button>
          </div>
          {chosen.length > 0 && <div className="space-y-1">
            {chosen.map(skill => {
              const sources = actualSources.filter(s=>s.key===skill.key);
              const options = skill.sources.filter(s=>s.cardId && !actualIds.has(s.cardId)).sort((a,b)=>Number(ownedIds.has(b.cardId))-Number(ownedIds.has(a.cardId)) || b.chance-a.chance);
              const alternatives = [...new Map(options.map(s=>[s.cardId,s])).values()].slice(0,3);
              return <div key={skill.key} className="p-2.5 bg-surface border border-line rounded-control min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2"><span className="text-xs font-extrabold text-ink">{skill.name}{recommendedByKey.has(skill.key) && <small className="ml-1 editorial-accent">★ Top {recommendedByKey.get(skill.key).rank}</small>}{!skill.compatible && <small className="ml-1 text-gold-text">fora do alvo</small>}</span><button type="button" onClick={()=>toggle(skill.key)} className="text-2xs font-bold text-ink-secondary underline shrink-0" aria-label={'Remover '+skill.name}>Remover</button></div>
                {sources.length>0 ? sources.map((src,i)=><p key={i} className="text-2xs text-ink-secondary break-words">{src.cardName || 'Uma em treino'} · {src.name} ({src.source}) · {src.chance}% base ao aprender</p>) : <p className="text-2xs text-gold-text">Sem fonte na build atual.</p>}
                {!sources.length && alternatives.length>0 && <p className="text-2xs text-ink-secondary">Opções: {alternatives.map(s=>s.cardName+(ownedIds.has(s.cardId)?' (possui)':' (catálogo)')).join(' · ')}</p>}
              </div>;
            })}
          </div>}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {[
          ['Blue Spark · ' + label, 'Meta: ' + targets[stat] + ' ' + label + '. Atributo sorteado entre os cinco; 600+ habilita 3★ e acima de 1100 melhora a chance condicional. Busque 600 nos demais quando possível.'],
          ['Pink Spark · ' + pinkLabel, 'Aptidão atual: ' + rank + '. O Spark só pode sair entre aptidões A/S na conclusão da Career; mantenha a aptidão desejada elegível.'],
          ['White Sparks · Skills', 'Aprenda skills úteis à linhagem: chance-base de 20% (normal), 25% (◎), 40% (Gold para a versão base). Hints sozinhos não bastam; cada família tem um único sorteio.'],
          ['Afinidade · Corridas G1', 'Prefira Parents com afinidade de personagem e planeje vitórias G1 em comum com a linhagem. Cada G1 compartilhada elegível acrescenta 3 pontos ao cálculo atual; não repita a corrida só pelo Spark.'],
          ['Green Spark · Unique', effectiveInstance?.starUnlock >= 3 ? 'A Uma tem Star Unlock 3★ ou superior e pode gerar a Unique herdável.' : 'A Unique herdável requer Star Unlock 3★ ou superior no início da Career.'],
          ['Meta da linhagem', 'Até 9★ azuis por lado (Parent + 2 Grandparents), 18★ no total. Priorize Sparks e skills que a futura Uma realmente precisa.'],
        ].map(([title, desc]) => <div key={title} className="bg-subsurface border border-line rounded-control p-3 space-y-1"><h4 className="text-xs font-extrabold text-ink">{title}</h4><p className="text-xs text-ink-secondary">{desc}</p></div>)}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-2xs text-ink-secondary">Fontes de mecânicas: {PARENT_SOURCES.map(source => <a key={source.url} className="text-sakura underline" href={source.url} target="_blank" rel="noreferrer">{source.title}</a>)}</div>
    </Panel>
  );
}
