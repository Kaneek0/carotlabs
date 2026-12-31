import { RACE_SKILLS, getUmalatorUnique, clampRaceStat } from './umalatorRace';
import { personalizedCmEssentialGroups, cmEssentialSources, cmSkillAvailable, cmSkillRequiresChange } from './cmEssentialSkills';
import { cmSkillCompatible, cmCourseFacts } from './dynamicCmGuide';
import { lookupSkillMeta } from './SkillRecommender';
import { CM_PLANS } from '../data/championsMeetingEditions';
import { PISCES_SKILL_BUILDS, PISCES_SHARED_SKILLS } from '../data/championsPiscesRecipes';

const statsMap={Speed:'speed',Stamina:'stamina',Power:'power',Guts:'guts',Wisdom:'wisdom'};
const sourceRank={native:6,deck:6,saved:5,career:6,inherit:4,owned:3,missing:2,unknown:0,otherUma:0,locked:3};
const isInherited=m=>/^9\d{5}$/.test(m.id);
export function createCmRacePreset({repo,edition,uma,style,role='race',build,ownedUmas=[],ownedCards=[],ownedParents=[]}){
  if(!uma||!repo)return null;
  const instance=ownedUmas.find(u=>u.umaId===uma.id);
  const starCount=instance?.starUnlock||Math.max(3,uma.baseRarity||3);
  const native=getUmalatorUnique(uma,starCount);
  const facts=cmCourseFacts(edition,style);
  const slots=new Map(),planned=new Set();
  let inheritedCount=0, borrowedCount=0;
  const add=(id,source=null)=>{
    const skill=RACE_SKILLS.get(String(id)), meta=lookupSkillMeta(String(id));
    if(!skill||!meta||skill.id===native?.id||skill.kind==='unique'||!cmSkillCompatible(meta,edition,style,facts)||slots.has(skill.group))return false;
    if(isInherited(meta) && inheritedCount>=2)return false;
    if(isInherited(meta)&&source?.borrowed&&borrowedCount>=1)return false;
    if(isInherited(meta)){inheritedCount++; if(source?.borrowed)borrowedCount++;}
    slots.set(skill.group,skill.id);
    if(source&&!['native','deck','saved','career'].includes(source.status))planned.add(skill.id);
    return true;
  };
  const ctx={repo,uma,ownedUmas,ownedCards,ownedParents,deckCards:build?.cards||[]};
  const priorityGroups=personalizedCmEssentialGroups(edition,style,ctx);
  const curated=edition.number===23?PISCES_SKILL_BUILDS[role==='debuff'?'debuff':style]?.[uma.id]||[]:[];
  const festive=edition.number===23&&style==='PaceChaser'&&uma.id==='uma_100602';
  for(const s of curated){
    const meta=lookupSkillMeta(s.id);
    if(!meta)continue;
    const source=cmEssentialSources(meta,ctx);
    // The historical editorial route is a planned build when opened from the Uma list;
    // if a concrete deck was selected, only import obtainable sources in that deck.
    if(cmSkillAvailable(source)||(!build&&cmSkillRequiresChange(source)))add(s.id,source);
  }
  if(role!=='debuff'&&!festive){
    for(const group of priorityGroups){
      if(group.priority==='conditional'&&!['greens','hill'].includes(group.id))continue;
      const opts=group.options
        .filter(({source,meta})=>sourceRank[source.status]>0 && RACE_SKILLS.has(meta.id))
        .sort((a,b)=>sourceRank[b.source.status]-sourceRank[a.source.status]||Number(b.meta.rarity==='gold')-Number(a.meta.rarity==='gold'));
      let want=group.id==='pace'?4:group.id==='greens'?3:group.id==='recovery'&&edition.meters>=3000?2:1;
      // One option per family; recovery can select independent sources only.
      for(const {meta,source} of opts){
        if(want<=0)break;
        if(source.status==='native'&&isInherited(meta)&&native?.id==='1'+meta.id.slice(1)){want--;continue;}
        if(add(meta.id,source))want--;
      }
    }
    const priorityParent=build?.parents?.[0];
    if(priorityParent?.id){
      const meta=lookupSkillMeta(priorityParent.id);
      if(meta){
        const source=cmEssentialSources(meta,ctx);
        if(cmSkillAvailable(source))add(meta.id,source);
      }
    }
    const extra=(build?.skills||[]).flatMap(s=>{
      if(s.unlocked===false||s.role==='Tática / Debuff')return [];
      const m=lookupSkillMeta(s.skillName);
      return m&&RACE_SKILLS.has(m.id)?[m]:[];
    });
    for(const meta of extra){
      if(slots.size>=16)break;
      // Never add a different Unique, an evolved skill without a verified route, or negative HP recovery.
      if(meta.isEvolved || meta.rarity==='unique' || isInherited(meta) || meta.effects?.some(e=>e.type===9&&e.value<0))continue;
      const source=cmEssentialSources(meta,ctx);
      if(['native','deck'].includes(source.status))add(meta.id,source);
    }
  }
  if(festive)for(const s of PISCES_SHARED_SKILLS){
    const meta=lookupSkillMeta(s.id);if(!meta)continue;
    const source=cmEssentialSources(meta,ctx);
    if(cmSkillAvailable(source)||(!build&&cmSkillRequiresChange(source)))add(s.id,source);
  }
  const legacy=CM_PLANS[edition.number]?.byStyle[style];
  const first=(value,fallback)=>Number(String(value||'').split('-')[0])||fallback;
  const target=build?.context?.target || (role==='debuff'?{Speed:1200,Stamina:800,Power:1000,Guts:650,Wisdom:1200}:{
    Speed:first(legacy?.speed,1400),Stamina:first(legacy?.stamina,edition.distance==='Long'?1200:800),
    Power:first(legacy?.power,1200),Guts:650,Wisdom:first(legacy?.wit,1000)
  });
  const stats=Object.fromEntries(Object.entries(statsMap).map(([k,v])=>[v,clampRaceStat(target[k])]));
  return {editionNumber:edition.number,umaId:uma.id,style,role,stats,skillIds:[...slots.values()],plannedSkillIds:[...planned],
    scenarioId:build?.context?.scenarioId || CM_PLANS[edition.number]?.scenario, mode:build?.reference===false?'inventory':'reference',
    aptitudes:{surface:'A',distance:'S',style:'A'},starCount,includeUnique:true};
}
