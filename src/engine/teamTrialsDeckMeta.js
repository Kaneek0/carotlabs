
const DIVISIONS={Sprint:1,Mile:2,Medium:3,Long:4};
const STYLES={FrontRunner:1,PaceChaser:2,LateBloomer:3,EndRunner:4};
const SEASON_MIN=30;

export function resolveTeamTrialsDeckMeta({ scenarioId, distance, style, surface }, source=null) {
  if (!source?.groups) return null;
  const division=surface==='Dirt' ? (distance==='Mile'?5:null) : surface==='Turf'?DIVISIONS[distance]:null;
  const styleNumber=STYLES[style];
  if(!division||!styleNumber)return null;
  const prefix=[scenarioId,division].join('|');
  const exact=source.groups?.[prefix+'|'+styleNumber];
  const pooled=source.groups?.[prefix];
  const chosen=exact?.builds>=SEASON_MIN ? exact : pooled?.builds>=SEASON_MIN ? pooled:null;
  if(!chosen)return null;
  const scope=chosen===exact?'strategy':'division';
  const usage=chosen.cards.map(([cardId,count,sumLB,nLB])=>({cardId,count,share:count/chosen.builds,
    averageLB:nLB?sumLB/nLB:null}));
  const cardBonuses=Object.fromEntries(usage.map(({cardId,share})=>[cardId,Math.round(32*Math.sqrt(Math.min(1,share)))]));
  // Ratios are observed only when all six support cards map to the local card catalog.
  const ratios=chosen.ratios.filter(([r,n])=>Object.values(r).reduce((a,b)=>a+b,0)===6&&n>=5&&
    (r.Group||0)+(r.Friend||0)<=1).map(([ratio,count])=>({ratio,count,share: count/chosen.knownRatioBuilds}));
  const deckCandidates=chosen.decks.map(([cardIds,count])=>({cardIds,count,share:count/chosen.builds}));
  const weekStart=source.weeks.at(-1)?.term;
  const weekEnd=source.weeks[0]?.term;
  return {
    id:'tt-observed:'+prefix+'|'+(scope==='strategy'?styleNumber:'all'),
    sourceMode:'observed_team_trials',
    source: source.source, sourceUrl:source.sourceUrl, updatedAt:source.collectedAt.slice(0,10),
    title:'Meta observado no Team Trials',
    sample:{builds:chosen.builds,scope,scenarioId,division,style:scope==='strategy'?style:null,
      weekStart,weekEnd,weeks:source.weeks.length,teamWeeks:source.teamWeeks,
      totalUniqueBuilds:source.uniqueBuilds,distinctTrainers:source.distinctTrainers,knownRatioBuilds:chosen.knownRatioBuilds,
      sourceUrl:source.sourceUrl},
    ratio:ratios[0]?.ratio||null,
    ratios,usage,cardBonuses,deckCandidates,
    // These are display/alternative pools, not a fixed deck recommendation.
    keyCardIds:usage.slice(0,6).map(c=>c.cardId),
    alternativeCardIds:usage.slice(6).map(c=>c.cardId),
  };
}

export function getMetaCardGuidanceBonus(cardId,entry,keyBonus=28,altBonus=14) {
  if(entry?.cardBonuses)return Number(entry.cardBonuses[cardId])||0;
  if(entry?.keyCardIds?.includes(cardId))return keyBonus;
  if(entry?.alternativeCardIds?.includes(cardId))return altBonus;
  return 0;
}

// Retain the normal app archetypes as fallback; use up to three distinct
// observed structures with evidence for the selected cohort.
export function applyObservedArchetypes(archetypes,entry) {
  if(!entry?.ratios?.length)return archetypes;
  const slots=['primary','second','third'];
  const result={...archetypes};
  const signature=r=>JSON.stringify(Object.entries(r||{}).sort(([a],[b])=>a.localeCompare(b)));
  const selected=new Set();
  const observed=entry.ratios.filter((r,i)=>i===0||r.count>=10&&r.share>=0.05).slice(0,3);
  for(let i=0;i<observed.length;i++){
    const slot=slots[i],cfg=result[slot],r=observed[i];
    selected.add(signature(r.ratio));
    result[slot]={...cfg,ratio:r.ratio,title:'Estrutura observada '+(i+1),
      description:'Estrutura vista em '+r.count+'/'+entry.sample.knownRatioBuilds+' builds classificadas. Adaptada ao inventário; presença não é taxa de vitória.',
      prioritizeSkills:true};
  }
  for(let i=observed.length;i<slots.length;i++){
    const slot=slots[i]; if(selected.has(signature(result[slot].ratio))){
      const alt=[archetypes.primary,archetypes.second,archetypes.third].find(cfg=>!selected.has(signature(cfg.ratio)));
      if(alt)result[slot]={...alt,id:result[slot].id};
    }
    selected.add(signature(result[slot].ratio));
  }
  return result;
}
