import { readFile, writeFile, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { RUNTIME_DATA_FILES, RUNTIME_SCHEMA, validateRuntimeDataset } from '../src/engine/runtimeData.js';

const PUBLISHED_MANIFEST='https://kaneek0.github.io/carotlabs/data/runtime/manifest.json';
const ROOT=new URL('../',import.meta.url);
const SKILL_SOURCE='https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/skills_all.json';
export const REFRESH_SPECS=[
  { name:'skillMeta',script:'build-skill-meta.mjs' },
  { name:'communitySupportUsage',script:'import-umas-gg-support-usage.mjs' },
  { name:'teamTrialsDeckUsage',script:'import-umas-gg-tt-decks.mjs',terms:'rolling' },
  { name:'teamTrialsGlobalUsage',script:'import-umas-gg-uma-usage.mjs',terms:'rolling' },
  { name:'teamTrialsParentUsage',script:'import-umas-gg-parent-usage.mjs',terms:'completed' },
  { name:'championsCalendar',script:'import-champions-calendar.mjs' },
  { name:'globalTimeline',script:'import-global-timeline.mjs' },
];
const hash=raw=>createHash('sha256').update(raw).digest('hex');
const dateNum=(raw)=>Number.isFinite(Date.parse(raw))?Date.parse(raw):0;
const day=86400000;
export function rollingTerms(now=new Date(),includeCurrent=true,count=6){
  const monday=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7));
  if(!includeCurrent)monday.setUTCDate(monday.getUTCDate()-7);
  return Array.from({length:count},(_,i)=>new Date(monday.getTime()-i*7*day).toISOString().slice(0,10).replaceAll('-',''));
}
function latestWeek(dataset){return (dataset.weeks||[]).slice().sort((a,b)=>String(b.term).localeCompare(String(a.term)))[0] || dataset;}
function dateAtLeast(after,before){return dateNum(after)>=dateNum(before);}
function preservesConfirmedCalendar(candidate,prior){
  return prior.editions.every(p=>candidate.editions.some(c=>c.number===p.number&&(!p.end||Boolean(c.end)||Date.parse(c.start)!==Date.parse(p.start))));
}
export function isNonRegressing(name,candidate,prior){
  if(!prior)return true;
  switch(name){
    case 'skillMeta': return Object.keys(prior.byId).every(id=>candidate.byId[id]) && dateAtLeast(candidate.meta?.generatedAt,prior.meta?.generatedAt);
    case 'communitySupportUsage': return Object.entries(prior.periods).every(([period,scenarios])=>Object.entries(scenarios).every(([id,old])=>{
      const next=candidate.periods?.[period]?.[id];return next&&dateAtLeast(next.updated,old.updated);
    }));
    case 'teamTrialsDeckUsage':
    case 'teamTrialsGlobalUsage': {
      const a=latestWeek(candidate),b=latestWeek(prior);
      // Rolling six-week window can discard the oldest term, but cannot roll
      // back the newest term/capture or silently shrink the published window.
      return (candidate.weeks?.length||0)>=(prior.weeks?.length||0) && (a.term>b.term || a.term===b.term&&dateAtLeast(a.capturedAt,b.capturedAt));
    }
    case 'teamTrialsParentUsage':return candidate.term>prior.term || candidate.term===prior.term&&dateAtLeast(candidate.capturedAt,prior.capturedAt);
    case 'championsCalendar':return dateAtLeast(candidate.updatedAt,prior.updatedAt)&&preservesConfirmedCalendar(candidate,prior);
    default:return dateAtLeast(candidate.updatedAt||candidate.collectedAt,prior.updatedAt||prior.collectedAt);
  }
}
export async function loadPublishedSnapshots(fetcher=fetch,names=REFRESH_SPECS.map(s=>s.name),base=PUBLISHED_MANIFEST){
  const out={available:false,missing:false,entries:{},missingNames:[],failedNames:[]};
  try {
    const res=await fetcher(base,{signal:AbortSignal.timeout(15000),cache:'no-store',redirect:'error'});
    if(res.status===404){out.available=true;out.missing=true;out.missingNames=[...names];return out;}
    if(!res.ok)throw Error('HTTP '+res.status);
    const manifest=await res.json();
    if(manifest?.schemaVersion!==RUNTIME_SCHEMA||!manifest.files||typeof manifest.files!=='object')throw Error('Incompatible manifest');
    out.available=true;
    await Promise.all(names.map(async name=>{
      const entry=manifest.files[name];if(!entry){out.missingNames.push(name);return;}
      try{
        if(!/^[a-f0-9]{64}$/.test(entry.sha256)||entry.path!==name+'-'+entry.sha256+'.json')throw Error('Invalid asset path');
        const response=await fetcher(new URL(entry.path,base).href,{signal:AbortSignal.timeout(20000),cache:'no-store',redirect:'error'});
        if(!response.ok)throw Error('HTTP '+response.status);
        const raw=await response.text();if(hash(raw)!==entry.sha256)throw Error('Hash mismatch');
        const data=JSON.parse(raw);if(!validateRuntimeDataset(name,data))throw Error('Invalid dataset');
        out.entries[name]={data,raw};
      }catch{out.failedNames.push(name);}
    }));
  }catch{ /* Unknown prior snapshot: refuse a failing refresh rather than roll back published data. */ }
  return out;
}
const diskStore={
  async read(name){const file=RUNTIME_DATA_FILES[name];if(!file)throw Error('Unknown dataset '+name);return readFile(new URL('src/data/'+file,ROOT),'utf8');},
  async write(name,raw){const file=RUNTIME_DATA_FILES[name];if(!file)throw Error('Unknown dataset '+name);const dest=new URL('src/data/'+file,ROOT),tmp=new URL('src/data/'+file+'.refresh-tmp',ROOT);await writeFile(tmp,raw);await rename(tmp,dest);},
};
async function runImport(spec,args){
  const script=fileURLToPath(new URL('scripts/'+spec.script,ROOT));
  await new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[script,...args],{cwd:fileURLToPath(ROOT),stdio:'inherit',windowsHide:true,timeout:180000});
    child.once('error',reject);child.once('exit',(code,signal)=>code===0?resolve():reject(Error(spec.script+' failed ('+(signal||code)+')')));
  });
}
function parseValidated(name,raw){const data=JSON.parse(raw);if(!validateRuntimeDataset(name,data))throw Error('Invalid output: '+name);return {raw,data};}
function viable(name,data){
  return name!=='skillMeta' || data.meta?.source===SKILL_SOURCE;
}
// Each import is isolated and transactional with respect to its dataset. If a
// source fails, restore the newer of bundled and verified published snapshots.
// If published fallback could exist but is unreachable/corrupt, fail closed
// rather than replace it with an older checkout on scheduled deployment.
export async function refreshRuntimeData({store=diskStore,runner=runImport,fetcher=fetch,now=new Date(),specs=REFRESH_SPECS,log=console.log}={}){
  const active=specs.filter(spec=>RUNTIME_DATA_FILES[spec.name]);
  const published=await loadPublishedSnapshots(fetcher,active.map(s=>s.name));
  const results=[];const unsafe=[];
  for(const spec of active){
    const {name}=spec;
    const bundled=parseValidated(name,await store.read(name));
    const previous=published.entries[name];
    const baseline=previous&&isNonRegressing(name,previous.data,bundled.data)?previous:bundled;
    if(baseline!==bundled)await store.write(name,baseline.raw);
    const argsList=spec.terms==='rolling'?[rollingTerms(now,true),rollingTerms(now,false)]:spec.terms==='completed'?[rollingTerms(now,false,1)]:[[]];
    let accepted=false;let error;
    // The Windows importers also run under Linux Actions. Their validated
    // output paths are unchanged and no git commit is created by this pipeline.
    for(const args of argsList){
      try{
        await runner(spec,args);
        const candidate=parseValidated(name,await store.read(name));
        if(!viable(name,candidate.data))throw Error('Remote source fallback is not fresh');
        if(!isNonRegressing(name,candidate.data,baseline.data))throw Error('Source returned an older/partial snapshot');
        accepted=true;results.push({name,status:'updated'});log('[runtime-refresh] '+name+': validated');break;
      }catch(err){
        error=err;await store.write(name,baseline.raw);
      }
    }
    if(!accepted){
      const knownPrior=published.available&&(Boolean(previous)||published.missingNames.includes(name));
      // Incremental calendars need confirmed prior state; never rebuild only
      // from an old seed if the existing published files could not be read.
      if(!knownPrior) unsafe.push(name);
      results.push({name,status:'retained',reason:String(error?.message||error||'Source unavailable')});
      log('[runtime-refresh] '+name+': retained valid snapshot ('+(error?.message||'unavailable')+')');
    } else if((name==='championsCalendar'||name==='globalTimeline')&&(!published.available||published.failedNames.includes(name))) {
      unsafe.push(name);
    }
  }
  if(unsafe.length)throw Error('Cannot verify newer deployed fallback; leave Pages unchanged: '+[...new Set(unsafe)].join(', '));
  return results;
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  if(!process.argv.includes('--apply'))throw Error('Use --apply only in an ephemeral build checkout or intentional refresh.');
  const results=await refreshRuntimeData();console.log(JSON.stringify(results));
}