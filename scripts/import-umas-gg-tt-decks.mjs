import { readFile, writeFile, rename } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import { createHash } from 'node:crypto';

const API='https://umas.gg/api/v1/tt/builds';
const terms=process.argv.slice(2).filter(x=>/^\d{8}$/.test(x)).sort().reverse();
if(terms.length===0||terms.length>8||new Set(terms).size!==terms.length)throw Error('Informe até 8 segundas-feiras distintas YYYYMMDD.');
const scenarioIds={1:'scenario_ura',2:'scenario_unity_cup',3:'scenario_grand_live',4:'scenario_mnt',5:'scenario_grandmasters'};
const master=JSON.parse(await readFile(new URL('../src/data/game_master.json',import.meta.url)));
const typeById=new Map(master.supportCards.map(c=>[Number(c.rawId||c.id.replace('card_','')),c.cardType]));
const groups=new Map(), seenFingerprints=new Set(), trainers=new Set(), weeks=[], cards=new Set(), unknown=new Set();
let observations=0, complete=0, duplicates=0, unknownStyle=0;
const sortedObject=o=>Object.entries(o||{}).sort(([a],[b])=>a.localeCompare(b));
const hash=b=>createHash('sha256').update(JSON.stringify(b)).digest('hex');
function accumulate(key, deck, typeEntries) {
  if(!groups.has(key))groups.set(key,{builds:0,cards:new Map(),ratios:new Map(),decks:new Map(),knownRatioBuilds:0});
  const g=groups.get(key);g.builds++;
  const signature=deck.map(c=>c.id).sort((a,b)=>a-b).join(',');
  g.decks.set(signature,(g.decks.get(signature)||0)+1);
  for(const {id,limit_break} of deck){
    const v=g.cards.get(id)||[0,0,0];
    v[0]++; if(Number.isInteger(limit_break)&&limit_break>=0&&limit_break<=4){v[1]+=limit_break;v[2]++}
    g.cards.set(id,v);cards.add(id);
  }
  if(typeEntries){
    const sig=JSON.stringify(typeEntries);
    g.ratios.set(sig,(g.ratios.get(sig)||0)+1);g.knownRatioBuilds++;
  }
}
for(const term of terms){
  const ranks=new Set(),slots=new Set(),dataRows=[];
  let capturedAt,total;
  for(let page=1;;page++){
    const u=new URL(API);u.search=new URLSearchParams({term,page,per:500});
    const response=await fetch(u,{signal:AbortSignal.timeout(50000)});
    if(!response.ok)throw Error('HTTP '+response.status+' em '+term+' página '+page);
    const data=await response.json();
    if(String(data.term_id)!==term||data.page!==page||!Array.isArray(data.builds)||!Number.isFinite(Date.parse(data.captured_at)))throw Error('Resposta divergente '+term);
    if(page===1){capturedAt=data.captured_at;total=data.total;}
    if(total!==1500||data.total!==total||data.captured_at!==capturedAt)throw Error('Snapshot incompleto/instável em '+term+'; preserve o anterior.');
    for(const b of data.builds){
      const k=[b.board_rank,b.distance_type,b.member_id].join('|');
      if(slots.has(k)||!Number.isInteger(b.board_rank)||b.board_rank<1||b.board_rank>100||
        ![1,2,3,4,5].includes(b.distance_type)||
        !/^\d{1,12}$/.test(String(b.viewer_id))||Number(b.viewer_id)<=0)throw Error('Slot inválido em '+term);
      slots.add(k);ranks.add(b.board_rank);trainers.add(String(b.viewer_id));dataRows.push(b);
    }
    if(dataRows.length>=total)break;
    await pause(350);
  }
  if(dataRows.length!==1500||ranks.size!==100)throw Error('Semana incompleta '+term);
  let weekKnown=0,weekUnique=0;
  for(const b of dataRows){
    observations++;
    const deck=Array.isArray(b.support_cards)?b.support_cards:[];
    if(deck.length!==6||new Set(deck.map(c=>c.id)).size!==6||deck.some(c=>!Number.isInteger(c.id)||c.id<=0))continue;
    const scenario=scenarioIds[b.scenario_id];if(!scenario)continue;
    complete++;weekKnown++;
    // Same trainer and exact observable trained build (stats, version, profile, supports/LB, skill IDs/levels).
    // Viewer IDs and fingerprints remain in memory only. Distinct builds from the same trainer are retained.
    const key=hash([String(b.viewer_id),b.card_id,b.distance_type,b.running_style,b.scenario_id,b.rank_score,sortedObject(b.stats),sortedObject(b.aptitudes),
      deck.map(c=>[c.id,c.limit_break]).sort((a,b)=>a[0]-b[0]),
      (b.skills||[]).map(s=>[s.id,s.level]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])]);
    if(seenFingerprints.has(key)){duplicates++;continue;}
    seenFingerprints.add(key);weekUnique++;
    const types={};let known=true;
    for(const c of deck){const t=typeById.get(c.id);if(!t){known=false;unknown.add(c.id)}else types[t]=(types[t]||0)+1;}
    const ratio=known?Object.entries(types).sort(([a],[b])=>a.localeCompare(b)):null;
    accumulate([scenario,b.distance_type].join('|'),deck,ratio);
    if([1,2,3,4].includes(b.running_style)) accumulate([scenario,b.distance_type,b.running_style].join('|'),deck,ratio); else unknownStyle++;
  }
  if(weekKnown<0.95*1500)throw Error('Cobertura de suportes insuficiente '+term);
  weeks.push({term:term.slice(0,4)+'-'+term.slice(4,6)+'-'+term.slice(6),capturedAt,teams:ranks.size,observations:dataRows.length,completeDecks:weekKnown,newUniqueBuilds:weekUnique});
  console.log(term,'complete decks',weekKnown,'new unique fingerprints',weekUnique);
  await pause(350);
}
const outputGroups={};
for(const [key,g] of groups){
  outputGroups[key]={builds:g.builds,knownRatioBuilds:g.knownRatioBuilds,
    cards:[...g.cards].sort((a,b)=>b[1][0]-a[1][0]||a[0]-b[0]).map(([id,[n,sum,lbKnown]])=>['card_'+id,n,sum,lbKnown]),
    ratios:[...g.ratios].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([ratio,n])=>[Object.fromEntries(JSON.parse(ratio)),n]),
    decks:[...g.decks].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,40).map(([ids,n])=>[ids.split(',').map(id=>'card_'+id),n])};
}
const result={region:'Global',source:'Data: umas.gg',sourceUrl:'https://umas.gg/team-trials?view=meta',apiDocsUrl:'https://umas.gg/api-docs',endpoint:API,collectedAt:new Date().toISOString(),
  weeks,teamsPerWeek:100,teamWeeks:weeks.length*100,distinctTrainers:trainers.size,observations,completeDecks:complete,uniqueBuilds:seenFingerprints.size,duplicateBuildObservations:duplicates,distinctCards:cards.size,unknownStyle,unknownCardIds:[...unknown].sort((a,b)=>a-b),
  methodology:'Official weekly top 100 team snapshots; latest first, exact observable build fingerprints deduplicated per trainer across weeks. Includes current week if requested. Denominator is distinct complete support decks from observed builds in each scenario/division/style. Does not measure victories and is not a top 500 ranking.',
  groups:outputGroups};
const dest=new URL('../src/data/team_trials_deck_usage.json',import.meta.url);const temp=new URL('../src/data/team_trials_deck_usage.json.tmp',import.meta.url);
await writeFile(temp,JSON.stringify(result)+'\n');await rename(temp,dest);
console.log(JSON.stringify({weeks:weeks.length,teamWeeks:result.teamWeeks,distinctTrainers:result.distinctTrainers,observations,complete,unique:result.uniqueBuilds,duplicateBuildObservations:duplicates,cards:cards.size,unknownCards:unknown.size,groups:Object.keys(outputGroups).length}));
