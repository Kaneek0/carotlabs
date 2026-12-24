import { getSkillMetaRecords, lookupSkillMeta, evaluateSkillFit } from './skills/classify';
import { TEAM_TRIALS_ULTIMATE_CATALOG } from '../data/skillTables';

export const PARENT_DISTANCES = ['Sprint', 'Mile', 'Medium', 'Long'];
export const PARENT_STYLES = [
  { value: 'FrontRunner', label: 'Front Runner' },
  { value: 'PaceChaser', label: 'Pace Chaser' },
  { value: 'LateBloomer', label: 'Late Surger' },
  { value: 'EndRunner', label: 'End Closer' },
];

export function resolveParentGoal(params) {
  if (params.goalMode !== 'parents') return null;
  return {
    distance: params.parentDistance || params.distance || 'Mile',
    style: params.parentStyle || params.style || 'PaceChaser',
    surface: params.parentSurface || params.surface || 'Turf',
    skills: [...new Set(params.parentSkillGoals || [])].slice(0, 8),
  };
}

export function parentSkillKey(name) {
  const meta = lookupSkillMeta(name);
  if (!meta || !['white', 'gold'].includes(meta.rarity) || meta.isEvolved) return null;
  return meta.groupId && String(meta.groupId) !== '0' ? String(meta.groupId) : String(meta.id);
}

export function parentSparkChance(name) {
  const meta = lookupSkillMeta(name);
  if (!parentSkillKey(name)) return null;
  return meta.rarity === 'gold' ? 40 : meta.name.includes('◎') ? 25 : 20;
}

// Only real, recognized Global catalog skill families; ignore initial stat bonuses.
export function parentCardSources(card) {
  const sources = [];
  for (const skill of card?.hints || []) {
    const key = parentSkillKey(skill);
    if (key) sources.push({ key, name: skill, chance: parentSparkChance(skill), source: 'Hint', cardId: card.id, cardName: card.name });
  }
  for (const skill of card?.goldSkillInfo?.goldSkills || []) {
    const key = parentSkillKey(skill);
    if (key) sources.push({ key, name: skill, chance: parentSparkChance(skill), source: card.goldSkillInfo.goldSkillStatus === 'guaranteed' ? 'Evento Gold' : 'Evento Gold · RNG/sem garantia', cardId: card.id, cardName: card.name });
  }
  return sources;
}

export function parentUmaSources(uma, instance) {
  const result = [];
  for (const name of uma?.innateSkills || []) {
    const key = parentSkillKey(name);
    if (key) result.push({ key, name, chance: parentSparkChance(name), source: 'Hint nativo', available: true });
  }
  for (const skill of uma?.awakeningSkills || []) {
    const key = parentSkillKey(skill.skillName);
    if (key) result.push({ key, name: skill.skillName, chance: parentSparkChance(skill.skillName), source: 'Awakening Lv ' + skill.potentialLevel, available: (instance?.potentialLevel || 0) >= skill.potentialLevel });
  }
  return result;
}

export function buildParentSkillCatalog(cards, uma, instance, goal) {
  const groups = new Map();
  for (const item of [...cards.flatMap(parentCardSources), ...parentUmaSources(uma, instance)]) {
    if (!groups.has(item.key)) groups.set(item.key, { key: item.key, sources: [] });
    groups.get(item.key).sources.push(item);
  }
  const whiteBases = new Map();
  for (const meta of getSkillMetaRecords()) {
    if (meta.rarity !== 'white' || meta.isEvolved) continue;
    const key = parentSkillKey(meta.id);
    if (key && (!whiteBases.has(key) || (whiteBases.get(key).name.includes('◎') && !meta.name.includes('◎')))) whiteBases.set(key, meta);
  }
  return [...groups.values()].flatMap(group => {
    const base = whiteBases.get(group.key);
    if (!base) return [];
    const compatible = (!base.distances?.length || base.distances.includes(goal.distance)) &&
      (!base.styles?.length || base.styles.includes(goal.style)) &&
      (!base.surface || base.surface === goal.surface || (Array.isArray(base.surface) && base.surface.includes(goal.surface)));
    const fit = evaluateSkillFit(base.name, { distance: goal.distance, style: goal.style, surface: goal.surface, goalMode: 'parents' });
    return [{ ...group, name: base.name, role: base.role, compatible, fitScore: fit?.fitScore || 0, specificDistance: Boolean(base.distances?.includes(goal.distance)), specificStyle: Boolean(base.styles?.includes(goal.style)) }];
  }).sort((a,b) => Number(b.compatible)-Number(a.compatible) || b.fitScore-a.fitScore || a.name.localeCompare(b.name));
}

// Editorial priorities (uma.guide Global Parenting Guide) combined with
// the exact compatible Global skill metadata. This is not measured player usage.
const PARENT_STYLE_PRIORITIES = {
  FrontRunner: ['groundwork', 'position sense', 'danger avoidance', 'front runner corners', 'front runner straightaways', 'early lead'],
  PaceChaser: ['nimble navigator', 'pace chaser corners', 'pace chaser straightaways', 'slipstream', 'playtime', 'ramp up'],
  LateBloomer: ['uma stan', 'nimble navigator', 'late surger corners', 'late surger straightaways', 'outer swell'],
  EndRunner: ['uma stan', 'nimble navigator', 'end closer corners', 'end closer straightaways', 'straightaway spurt'],
};
export function rankParentSkillRecommendations(catalog, goal, limit = 8) {
  const priority = PARENT_STYLE_PRIORITIES[goal.style] || [];
  const styleLabel = PARENT_STYLES.find(style=>style.value===goal.style)?.label || '';
  const fundamentals = [goal.distance, styleLabel].flatMap(label=>['Corners','Straightaways'].map(kind=>(label+' '+kind).toLowerCase()));
  const ranked = catalog.filter(skill => skill.compatible && skill.fitScore > 0 &&
    skill.sources.some(source=>source.cardId || source.available) &&
    skill.role !== 'Tática / Debuff' &&
    (skill.role !== 'Passiva (Verde)' || skill.specificDistance || skill.specificStyle))
    .map(skill => {
      const name = skill.name.toLowerCase();
      const priorityIndex = priority.findIndex(value=>name.startsWith(value));
      const longRecovery = ['Medium','Long'].includes(goal.distance) && skill.role === 'Recuperação';
      const specificDistance = skill.specificDistance || name.startsWith(goal.distance.toLowerCase() + ' ');
      const score = skill.fitScore + (priorityIndex >= 0 ? 32 - priorityIndex * 3 : 0) +
        (specificDistance ? 16 : 0) + (skill.specificStyle ? 14 : 0) +
        (longRecovery ? 6 : 0) + (skill.sources.some(source=>source.chance===40) ? 4 : 0);
      const fundamental = fundamentals.some(prefix=>name.startsWith(prefix));
      const reason = fundamental ? 'Fundamental para esta distância/estratégia' : priorityIndex >= 0 ? 'Prioridade para a estratégia escolhida'
        : specificDistance ? 'Alinhada à distância selecionada'
        : skill.specificStyle ? 'Compatível com a estratégia'
        : longRecovery ? 'Ajuda a sustentar a fase final' : 'Boa utilidade no perfil escolhido';
      return {...skill, recommendationScore: score, reason, fundamental};
    }).sort((a,b)=>b.recommendationScore-a.recommendationScore || a.name.localeCompare(b.name));
  // Reserve places for the distance/style corner and straightaway families,
  // then fill the remaining slots by the contextual ranking.
  const essential = ranked.filter(skill=>skill.fundamental).slice(0,limit);
  const keys = new Set(essential.map(skill=>skill.key));
  const chosen = [...essential, ...ranked.filter(skill=>!keys.has(skill.key)).slice(0,Math.max(0,limit-essential.length))];
  return chosen.sort((a,b)=>b.recommendationScore-a.recommendationScore || a.name.localeCompare(b.name));
}

// This compares plausible inheritance profiles, not a guaranteed race result.
export function rankParentInheritanceOptions(uma, instance, goal, axis) {
  const values = axis === 'distance' ? PARENT_DISTANCES : axis === 'surface' ? ['Turf','Dirt'] : PARENT_STYLES.map(style=>style.value);
  const aptitudes = axis === 'distance' ? uma?.distanceAptitude : axis === 'surface' ? uma?.surfaceAptitude : uma?.styleAptitude;
  const sources = parentUmaSources(uma, instance).filter(source=>source.available);
  const knownUnique = instance?.starUnlock >= 3 ? TEAM_TRIALS_ULTIMATE_CATALOG.filter(entry=>entry.umaId===uma?.id) : [];
  const rows = values.map(value=>{
    const candidate={...goal,[axis]:value};
    const eligible = ['A','S'].includes(aptitudes?.[value]);
    const families=new Map();
    for(const source of sources) {
      const fit=evaluateSkillFit(source.name,{distance:candidate.distance,style:candidate.style,surface:candidate.surface,goalMode:'parents',strictDistance:true});
      if(!fit || fit.role==='Tática / Debuff')continue;
      const meta=lookupSkillMeta(source.name);
      const relevant=(meta?.distances?.includes(candidate.distance)?12:0)+(meta?.styles?.includes(candidate.style)?16:0);
      const score=fit.fitScore/12+relevant+(source.chance===40?3:0);
      families.set(source.key,Math.max(families.get(source.key)||0,score));
    }
    const nativeScore=[...families.values()].sort((a,b)=>b-a).slice(0,5).reduce((a,b)=>a+b,0);
    const uniqueMatch=knownUnique.some(entry=>entry.distances.includes(candidate.distance)&&entry.styles.includes(candidate.style)&&entry.surfaces.includes(candidate.surface));
    return {value,eligible,score:nativeScore+(uniqueMatch?24:0)};
  });
  const best=Math.max(-Infinity,...rows.filter(row=>row.eligible).map(row=>row.score));
  // Both surfaces can yield the desired Pink Spark if A/S; don't suppress one
  // just because the chosen style has a slightly better White/Unique on the other.
  return rows.map(row=>({...row,recommended:row.eligible&&(axis==='surface'||Math.abs(row.score-best)<0.01)}));
}

export function selectedParentCardMatches(card, parentGoal) {
  const chosen = new Set(parentGoal?.skills || []);
  if (!chosen.size) return [];
  return [...new Map(parentCardSources(card).filter(s => chosen.has(s.key))
    .sort((a,b) => a.chance-b.chance).map(s => [s.key,s])).values()];
}

export function parentCoverageCount(items, goal) {
  const wanted = new Set(goal?.skills || []);
  return new Set(items.flatMap(item => item.parentSkillMatches || selectedParentCardMatches(item.master, goal))
    .filter(s => wanted.has(s.key)).map(s => s.key)).size;
}

// Editorial planning heuristics; Spark generation mechanics are documented by GameTora and uma.guide.
export const PARENT_STATS = ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom'];
export const normalizeParentStat = (stat) => PARENT_STATS.includes(stat) ? stat : 'Power';

export function parentTargetStats(scenario, distance, focus) {
  const target = normalizeParentStat(focus);
  const base = { Speed: 1000, Stamina: distance === 'Long' ? 1000 : distance === 'Medium' ? 800 : 600,
    Power: 800, Guts: 600, Wisdom: 800 };
  base[target] = 1101;
  return Object.fromEntries(PARENT_STATS.map(stat => [stat, Math.min(base[stat], scenario?.statCap?.[stat] || base[stat])]));
}

export function parentDeckArchetypes(focus, linkType, distance) {
  const stat = normalizeParentStat(focus);
  const hasLink = ['Group','Friend'].includes(linkType);
  const make = (extra) => {
    const ratio = {};
    [stat, stat, 'Speed', 'Wisdom', extra, hasLink ? linkType : (distance === 'Long' ? 'Stamina' : 'Speed')]
      .forEach(type => { ratio[type] = (ratio[type] || 0) + 1; });
    return ratio;
  };
  const alternate = stat === 'Wisdom' ? 'Power' : 'Wisdom';
  const makePlan = (id, title, extra, prioritizeSkills) => ({
    id, title, badge: 'PARENTS', description: 'Prioriza o atributo do Blue Spark, consistência na Career e Hints para White Sparks.',
    ratio: make(extra), rentalMode: 'auto', prioritizeSkills,
  });
  return { primary: makePlan('meta_primary', 'Foco Blue Spark', distance === 'Long' && stat !== 'Stamina' ? 'Stamina' : alternate, false),
    second: makePlan('skill_synergy', 'Foco Hints e Skill Pts', alternate, true),
    third: makePlan('alt_balance', 'Foco corridas e estabilidade', 'Stamina', false) };
}

export const PARENT_SOURCES = [
  { title: 'GameTora · Legacies', url: 'https://gametora.com/umamusume/legacies' },
  { title: 'uma.guide · Sparks & Inheritance', url: 'https://uma.guide/guides/sparks' },
  { title: 'uma.guide · Global Parenting Guide', url: 'https://uma.guide/guides/parenting-in-umamusume' },
  { title: 'GameTora · Affinity Calculator', url: 'https://gametora.com/umamusume/compatibility' },
];
