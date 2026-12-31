import fs from 'node:fs';
import { enrichFreeScouts } from './free-scout-timeline.mjs';
import { pathToFileURL } from 'node:url';
const HUB='https://mihonostudios.com/database/events';
const NEWS='https://umamusume.com/news/';
const OFFICIAL='https://umamusume.com/api/ajax/pr_info_detail?format=json';
const DAY=86400;
const TARGET=new URL('../src/data/global_timeline.json',import.meta.url);
const DATE=/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)?$/;
const stamp=s=>typeof s==='string'&&DATE.test(s)&&Number.isFinite(Date.parse(s));
const unix=n=>Number.isInteger(n)&&n>1600000000&&n<2200000000;
const iso=n=>new Date(n*1000).toISOString().replace('.000Z','Z');
const day=n=>iso(n).slice(0,10);
const safeText=v=>typeof v==='string'?Array.from(v.trim(), c=>c.codePointAt(0)<32||c.codePointAt(0)===127?' ':c).join('').slice(0,350):'';
const allowedId=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9_-]{1,120}$/i.test(v);
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const dateValue=e=>Date.parse(e.start||e.estimatedStart);
const statusBy=(g)=>Array.isArray(g?.by)?g.by:[];

/**
 * Parse the public SSR payload without evaluation or executing any website code.
 * This is a restricted table-index decoder, not a generic Nuxt runtime. We reject
 * unexpected tags/shapes and retain the prior snapshot on parse/schema failure.
 */
export function parseHubCalendar(html) {
  const script=String(html).match(/<script\b[^>]*\bid=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/);
  if(!script||script[1].length>12_000_000) throw new Error('Payload público do calendário ausente ou fora do limite.');
  const table=JSON.parse(script[1]);
  if(!Array.isArray(table)||table.length>200_000)throw new Error('Tabela de dados inesperada.');
  const candidates=table.filter(x=>isObj(x)&&Number.isInteger(x['db-events'])&&x['db-events']>=0);
  if(candidates.length!==1)throw new Error('Calendário db-events não identificado de maneira única.');
  const cache=new Map(), visiting=new Set();
  function resolve(ref,depth=0){
    if(!Number.isInteger(ref)||depth>32||ref>=table.length)throw new Error('Referência de dados inválida.');
    if(ref<0)return null;
    if(cache.has(ref))return cache.get(ref);
    if(visiting.has(ref))throw new Error('Referência circular inesperada.');
    visiting.add(ref);const node=table[ref];let value;
    if(Array.isArray(node)){
      if(typeof node[0]==='string'){
        if(node[0]!=='ShallowReactive'||node.length!==2)throw new Error('Tipo de payload não suportado.');
        value=resolve(node[1],depth+1);
      }else value=node.map(n=>resolve(n,depth+1));
    }else if(isObj(node)){
      value=Object.create(null);
      for(const [k,n] of Object.entries(node)) {
        if(['__proto__','constructor','prototype'].includes(k))throw new Error('Chave não suportada.');
        value[k]=resolve(n,depth+1);
      }
    }else value=node;
    visiting.delete(ref);cache.set(ref,value);return value;
  }
  const root=resolve(candidates[0]['db-events']);
  if(!isObj(root)||!stamp(root.generated)||!Array.isArray(root.events)||root.events.length<20||!isObj(root.refs?.card)||!isObj(root.refs?.support))throw Error('Esquema público do calendário alterado.');
  return root;
}
function categoryFor(e) {
  if(e.kind==='cm'||e.cat==='cm')return 'champions_meeting';
  if(e.cat==='scout'||['char','support'].includes(e.kind))return 'banner';
  if(e.cat==='campaign'||e.kind==='campaign')return 'campaign';
  if(['event','story','legend','scenario'].includes(e.cat)||['story','legend','scenario','event'].includes(e.kind))return 'event';
  return 'other';
}
function subtypeFor(e) {
  if(e.kind==='char')return 'Trainee Scout';
  if(e.kind==='support')return 'Support Card Scout';
  if(e.kind==='story')return 'Story Event';
  if(e.kind==='legend'||e.cat==='legend')return 'Legend Race';
  if(e.kind==='scenario')return 'Cenário';
  if(e.kind==='cm')return 'Champions Meeting';
  if(e.cat==='scout')return 'Scout';
  if(e.cat==='campaign')return 'Campanha';
  return safeText(e.sub)?.replaceAll('_',' ')||undefined;
}
function nameFor(e,refs) {
  if(e.kind==='char'&&Array.isArray(e.chars)){
    const titles=e.chars.map(id=>refs.card[id]).filter(Boolean).map(c=>safeText(c.name)+(safeText(c.epithet)?' '+safeText(c.epithet):''));
    if(titles.length===e.chars.length&&titles.length)return safeText(titles.join(' · '));
  }
  if(e.kind==='support'&&Array.isArray(e.cards)){
    const titles=e.cards.map(id=>refs.support[id]).filter(Boolean).map(c=>[safeText(c.rarity),safeText(c.name)].filter(Boolean).join(' '));
    if(titles.length===e.cards.length&&titles.length)return safeText(titles.join(' · '));
  }
  return safeText(e.name?.en)||safeText(e.tr)||safeText(e.name?.ja)||null;
}

const HUB_ORIGIN = 'https://mihonostudios.com';
const OFFICIAL_IMAGE_HOST = 'assets-webview-umamusume-en.akamaized.net';
function hubImage(raw){
  if(typeof raw!=='string'||!/^\/img\/events\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.webp$/i.test(raw))return null;
  return HUB_ORIGIN+raw;
}
export function imageForEvent(event, status){
  // Only Global announcement art is official. Every JP/legacy artwork remains
  // illustrative, even after a Global announcement if its artwork is unknown.
  const official=status==='confirmed'&&statusBy(event.g).includes('official')&&Number.isInteger(event.news)&&event.img?.official==='/img/events/news/'+event.news+'.webp'&&hubImage(event.img.official);
  if(official)return {imageUrl:official,imageKind:'official'};
  const illustration=hubImage(event.img?.banner)||hubImage(event.img?.hero)||hubImage(event.img?.title);
  return illustration?{imageUrl:illustration,imageKind:'illustrative'}:{};
}
export function officialBannerImage(message, eventId){
  const match=String(eventId).match(/^(?:char|support)-(\d+)$/);
  if(!match)return null;
  for(const src of String(message).matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)){
    try{
      const url=new URL(src[1].replaceAll('&amp;','&'));
      if(url.protocol==='https:'&&url.hostname===OFFICIAL_IMAGE_HOST&&!url.port&&!url.username&&!url.password&&new RegExp('^/contents/assets/images/uploads/Header/gacha_banner_'+match[1]+'_L\\d+\\.png$','i').test(url.pathname))return url.href;
    }catch{/* Invalid public image candidate ignored. */}
  }
  return null;
}

function summaryFor(e,status,g){
  let parts=[];
  if(e.kind==='cm'){
    const meters=Number(e.race?.distance),track=safeText(e.race?.trackName);
    if(track&&Number.isInteger(meters))parts.push(track+' · '+meters.toLocaleString('pt-BR')+' m · '+(e.race?.ground===2?'Dirt':'Turf'));
    if(status==='confirmed'&&unix(g.league))parts.push('Seleção de liga: consulte a outra data do calendário.');
    if(status==='estimated'&&unix(g.est?.community_league))parts.push('Seleção de liga estimada: '+day(g.est.community_league)+'.');
  }
  if(status==='estimated'){
    parts.push(statusBy(g).includes('community')?'Projeção do calendário comunitário; pode mudar.':'Projeção pelo ritmo observado do Global; pode mudar.');
  }else if(statusBy(g).includes('gamedata')&&!statusBy(g).includes('official')) parts.push('Datas publicadas a partir dos dados do servidor Global.');
  return parts.join(' ')||undefined;
}

/** Convert only the Global side (g). JP dates never serve as Global dates. */
export function projectTimeline(root,{pastDays=30,futureDays=180}={}){
  const now=Date.parse(root.generated)/1000;
  const min=now-pastDays*DAY,max=now+futureDays*DAY;
  const seen=new Set(),records=[];
  for(const e of root.events){
    if(!isObj(e)||!allowedId(e.id)||seen.has(e.id)||!isObj(e.g))continue;
    const g=e.g,provenance=statusBy(g),category=categoryFor(e), name=nameFor(e,root.refs);
    if(!name)continue;
    let row;
    const base={id:e.id,category,name,subtype:subtypeFor(e)};
    const cmNumber=category==='champions_meeting'&&Number.isInteger(e.cup)&&e.cup>0?e.cup:undefined;
    if(g.status==='confirmed'&&unix(g.start)&&(provenance.includes('official')||provenance.includes('gamedata'))){
      const end=unix(g.end)&&g.end>=g.start?g.end:null;
      const estimatedEnd=unix(g.end_est)&&g.end_est>=g.start&&!end?g.end_est:null;
      if(g.start>max||((end||estimatedEnd||g.start)<min))continue;
      const official=provenance.includes('official')&&Number.isInteger(e.news)&&e.news>0;
      row={...base,status:'confirmed',start:iso(g.start),
        ...(end?{end:iso(end)}:{}),...(estimatedEnd?{estimatedEnd:iso(estimatedEnd)}:{}),
        sourceUrl:official?NEWS+e.news+'/':HUB+'#ev-'+e.id,
        sourceLabel:official?'Cygames · anúncio oficial':'Uma Musume Hub · dados Global',
        summary:summaryFor(e,'confirmed',g),
        ...(cmNumber?{cmNumber,...(unix(g.league)&&g.league<=g.start?{leagueSelection:iso(g.league)}:{})}:{})};
    }else if(g.status==='estimated'&&(provenance.includes('pace')||provenance.includes('community'))){
      // In CM predictions community_league describes league selection, NOT Round 1.
      const cmPace=cmNumber&&unix(g.est?.pace)?g.est.pace:null;
      const lo=cmPace||(!cmNumber&&unix(g.lo)?g.lo:null);
      const hi=cmPace||(!cmNumber&&unix(g.hi)?g.hi:null)||lo;
      if(!lo||hi<lo||lo>max||hi<now)continue;
      row={...base,status:'estimated',estimatedStart:day(lo),
        ...(hi>lo&&day(hi)!==day(lo)?{estimatedStartLatest:day(hi)}:{}),
        ...(unix(g.end_est)&&g.end_est>=lo?{estimatedEnd:day(g.end_est)}:{}),
        ...(cmNumber?{cmNumber,...(unix(g.est?.community_league)?{estimatedLeagueSelection:day(g.est.community_league)}:{})}:{}),
        sourceUrl:HUB+'#ev-'+e.id,sourceLabel:'Uma Musume Hub · estimativa Global',summary:summaryFor(e,'estimated',g)};
    }else continue;
    seen.add(e.id); records.push(Object.fromEntries(Object.entries({...row,...imageForEvent(e,row.status)}).filter(([,v])=>v!==undefined)));
  }
  records.sort((a,b)=>dateValue(a)-dateValue(b)||a.id.localeCompare(b.id));
  // A truncated or changed upstream schema must not erase useful content.
  if(records.length<20||!records.some(e=>e.category==='banner'&&e.status==='estimated')||!records.some(e=>e.category==='champions_meeting'))throw Error('Calendário parcial ou sem previsão de banners/CM; mantendo snapshot anterior.');
  return {schemaVersion:1,region:'Global',updatedAt:new Date(root.generated).toISOString().replace('.000Z','Z'),events:records};
}
const FETCH_HEADERS={accept:'application/json, text/html;q=0.9,*/*;q=0.1','user-agent':'CarotLabs/1.0 public calendar importer'};
async function fetchPublic(url,init={}){
  const r=await fetch(url,{...init,headers:{...FETCH_HEADERS,...init.headers},signal:AbortSignal.timeout(18_000)});
  if(!r.ok)throw Error('HTTP '+r.status+' · '+new URL(url).hostname);
  return r;
}
/** Compare the structured source with official notices, checking exact UTC times.
 * This is optional corroboration: it never upgrades a projected date by itself.
 */
export function officialTimes(message) {
  const months={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
  const times=new Set();
  for(const m of String(message).matchAll(/(\d{1,2}):(\d{2})\s*([ap])\.m\.,?\s*([A-Z][a-z]{2})\s+(\d{1,2}),\s*(\d{4})/g)){
    if(!(m[4] in months))continue;
    const n=Date.UTC(+m[6],months[m[4]],+m[5],(+m[1]%12)+(m[3]==='p'?12:0),+m[2]);
    if(Number.isFinite(n))times.add(new Date(n).toISOString().replace('.000Z','Z'));
  }
  return times;
}
export async function crossCheckNotices(data,fetcher=fetchPublic){
  const now=Date.parse(data.updatedAt),ids=new Map();
  for(const event of data.events){
    if(event.status!=='confirmed'||!event.sourceUrl.startsWith(NEWS)||Date.parse(event.end||event.estimatedEnd||event.start)<now)continue;
    const match=event.sourceUrl.match(/\/news\/(\d+)\/$/);
    if(!match)continue;const id=Number(match[1]);
    const rows=ids.get(id)||[];rows.push(event);ids.set(id,rows);
  }
  const priority=[...ids].sort((a,b)=>Number(b[1].some(e=>e.category==='champions_meeting'))-Number(a[1].some(e=>e.category==='champions_meeting'))||
    Number(b[1].some(e=>e.category==='banner'))-Number(a[1].some(e=>e.category==='banner'))).slice(0,8);
  let checked=0,matched=0;
  for(const [id,rows] of priority){
    try {
      const r=await fetcher(OFFICIAL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({announce_id:id})});
      const json=await r.json();
      if(json.response_code!==1||json.detail?.announce_id!==id||typeof json.detail?.message!=='string')continue;
      const times=officialTimes(json.detail.message);checked++;
      for(const row of rows){
        if(times.has(row.start)&&(!row.leagueSelection||times.has(row.leagueSelection))){
          matched++;
          const direct=officialBannerImage(json.detail.message,row.id);
          if(direct){row.imageUrl=direct;row.imageKind='official';}
        }
      }
    }catch(error){console.warn('Aviso oficial '+id+' indisponível para conferência:',error.message);}
  }
  return {checked,matched};
}
export async function importTimeline({dryRun=false,target=TARGET,fetcher=fetchPublic}={}){
  const previous=fs.existsSync(target)?JSON.parse(fs.readFileSync(target,'utf8')):null;
  const source=await fetcher(HUB);
  const data=projectTimeline(parseHubCalendar(await source.text()));
  if(previous&&Date.parse(previous.updatedAt)>Date.parse(data.updatedAt))throw Error('Fonte mais antiga que snapshot local; não houve alteração.');
  const verification=await crossCheckNotices(data,fetcher);
  await enrichFreeScouts(data,fetcher,previous);
  console.log('Calendário Global: '+data.events.length+' registros ('+data.events.filter(x=>x.status==='confirmed').length+' confirmados); avisos oficiais conferidos '+verification.checked+', correspondências de início '+verification.matched+'.');
  if(!dryRun){
    const next=JSON.stringify(data,null,2)+'\n';
    if(!previous||JSON.stringify(previous,null,2)+'\n'!==next)fs.writeFileSync(target,next,'utf8');
  }
  return data;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  importTimeline({dryRun:process.argv.includes('--dry-run')}).catch(e=>{console.error('Importação não concluída; preservando os dados anteriores:',e.message);process.exitCode=1;});
}
