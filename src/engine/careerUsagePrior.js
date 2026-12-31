const SCENARIOS={scenario_ura:'1',scenario_unity_cup:'2',scenario_grand_live:'3',scenario_mnt:'4',scenario_grandmasters:'5'};
export const MAX_CAREER_USAGE_BONUS=18;
export function resolveCareerUsagePrior({scenarioId,goalMode='career'}={},source=null){
  if(goalMode!=='career'||source?.region!=='Global')return null;
  const id=SCENARIOS[scenarioId]; if(!id)return null;
  const row=source.periods?.['30']?.[id], sample=row?.careers;
  if(!Number.isInteger(sample?.decks)||sample.decks<100||!Array.isArray(sample.cards)||!Number.isFinite(Date.parse(row.updated))||!Number.isFinite(Date.parse(sample.from))||!Number.isFinite(Date.parse(sample.to)))return null;
  const seen=new Set(),usage=[];
  for(const record of sample.cards){
    if(!Array.isArray(record))return null;
    const [rawId,count]=record;
    if(!Number.isInteger(rawId)||rawId<=0||seen.has(rawId)||!Number.isInteger(count)||count<=0||count>sample.decks)return null;
    seen.add(rawId);usage.push({cardId:'card_'+rawId,count,share:count/sample.decks});
  }
  if(!usage.length)return null;
  usage.sort((a,b)=>b.count-a.count||a.cardId.localeCompare(b.cardId));
  return {id:'career-scenario-usage:'+id,sourceMode:'career_scenario_usage',sourceLabel:'Referência calculada com uso por cenário',source:'Data: umas.gg',sourceUrl:source.source,updatedAt:row.updated.slice(0,10),sample:{scope:'scenario',scenarioId,builds:sample.decks,from:sample.from,to:sample.to,sourceUrl:source.source},usage,cardBonuses:Object.fromEntries(usage.map(({cardId,share})=>[cardId,Math.round(MAX_CAREER_USAGE_BONUS*Math.sqrt(share))]))};
}
