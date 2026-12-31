import { readFile, writeFile, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { validateRuntimeDataset } from '../src/engine/runtimeData.js';

// Official Global news endpoints are used by umamusume.com itself. POST here
// only queries public notices; no account, cookie, or mutation is involved.
export const OFFICIAL_NEWS_INDEX = 'https://umamusume.com/api/ajax/pr_info_index?format=json';
export const OFFICIAL_NEWS_DETAIL = 'https://umamusume.com/api/ajax/pr_info_detail?format=json';
const CUPS = /Champions Meeting:\s*(Taurus Cup|Gemini Cup|Cancer Cup|Leo Cup|Virgo Cup|Libra Cup|Scorpio Cup|Sagittarius Cup|Capricorn Cup|Aquarius Cup|Pisces Cup|Aries Cup|MILE|DIRT|CLASSIC|LONG|SPRINT)\b/i;
const MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const DAY = 86400000;
const text = html => String(html || '').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,'')
  .replace(/&nbsp;|&#160;|\u00a0/gi,' ').replace(/&ndash;|&#8211;/gi,'–').replace(/&mdash;|&#8212;/gi,'—')
  .replace(/&amp;/gi,'&');
const lines = html => text(html).split(/\r?\n/).map(row => row.trim()).filter(Boolean);
const validName = s => typeof s === 'string' && /^[A-Za-z][A-Za-z .'-]{0,50}$/.test(s);
function section(html, heading) {
  const blocks = [...String(html || '').matchAll(/<h[23]\b[^>]*>([^<]+)<\/h[23]>/gi)];
  const idx = blocks.findIndex(m => text(m[1]).trim().toLowerCase() === heading.toLowerCase());
  if (idx < 0) return '';
  return String(html).slice(blocks[idx].index + blocks[idx][0].length, blocks[idx+1]?.index ?? String(html).length);
}
function parseDatePart(value, yearFallback = null) {
  const m = String(value || '').trim().match(/^(?:From\s+)?(\d{1,2}):(\d{2})\s*([ap])\.?m\.?\s*,\s*([A-Za-z]+)\s+(\d{1,2})(?:,\s*(\d{4}))?\s*$/i);
  if (!m) return null;
  const hour=Number(m[1]), minute=Number(m[2]), month=MONTHS.indexOf(m[4].slice(0,3).toLowerCase()), day=Number(m[5]);
  const year=Number(m[6] || yearFallback);
  if (hour<1 || hour>12 || minute>59 || month<0 || day<1 || day>31 || year<2025 || year>2100) return null;
  const d=new Date(Date.UTC(year,month,day,(hour%12)+(m[3].toLowerCase()==='p'?12:0),minute));
  if (d.getUTCDate()!==day || d.getUTCMonth()!==month || d.getUTCFullYear()!==year) return null;
  return { time:d.toISOString(), month, day, explicitYear:Boolean(m[6]) };
}
export function parseOfficialWindow(line) {
  if (!/\(UTC\)\s*$/i.test(line || '')) return null;
  const source=String(line).replace(/\(UTC\)\s*$/i,'').trim();
  const parts=source.split(/\s*[-–—]\s*/);
  if (parts.length===1) { const start=parseDatePart(parts[0]); return start?{start:start.time}:null; }
  if (parts.length!==2) return null;
  const end=parseDatePart(parts[1]); if(!end) return null;
  let start=parseDatePart(parts[0],new Date(end.time).getUTCFullYear()); if(!start) return null;
  if (!start.explicitYear && (start.month>end.month || (start.month===end.month && start.day>end.day)))
    start=parseDatePart(parts[0],new Date(end.time).getUTCFullYear()-1);
  if (!start || Date.parse(end.time)<=Date.parse(start.time) || Date.parse(end.time)-Date.parse(start.time)>30*DAY) return null;
  return {start:start.time,end:end.time};
}
function parseConditions(html) {
  const row=lines(section(html,'Race Conditions'))[0];
  if (!row) return null;
  const values=row.split('/').map(s=>s.trim());
  if (values.length<7 || values.length>9) return null;
  const [track,surface,length,direction,...rest]=values;
  const metersMatch=length?.match(/^([\d,]+)\s*m\s*\((Sprint|Mile|Medium|Long)\)$/i);
  const meters=Number(metersMatch?.[1].replace(/,/g,''));
  const turn=direction?.match(/^(Right|Left)-Handed$/i)?.[1];
  const season=rest.find(v=>['Spring','Summer','Fall','Winter'].includes(v));
  const weather=rest.find(v=>['Sunny','Cloudy','Rainy','Snowy'].includes(v));
  const condition=rest.find(v=>['Firm','Good','Soft','Heavy'].includes(v));
  const courseLayout=rest.find(v=>['Inner','Outer'].includes(v));
  const timeOfDay=rest.find(v=>['Morning','Midday','Afternoon','Evening','Night'].includes(v));
  if (!validName(track) || !['Turf','Dirt'].includes(surface) || !Number.isInteger(meters) || meters<1000 || meters>4000 || !turn || !season || !condition || !weather) return null;
  const distance=meters<=1400?'Sprint':meters<=1800?'Mile':meters<=2400?'Medium':'Long';
  if (metersMatch[2].toLowerCase()!==distance.toLowerCase()) return null;
  return { track,surface,meters,turn:turn[0].toUpperCase()+turn.slice(1).toLowerCase(),season,weather,condition,
    ...(courseLayout?{courseLayout}:{}),...(timeOfDay?{timeOfDay}:{}) };
}
export function parseOfficialNotice(detail) {
  const id=detail?.announce_id;
  const candidate=String(detail?.title || '').match(CUPS)?.[1];
  const name=candidate ? (candidate.toUpperCase()===candidate?candidate:candidate[0].toUpperCase()+candidate.slice(1).toLowerCase().replace(/\bcup\b/g,'Cup')) : null;
  const message=detail?.message;
  if (!Number.isInteger(id) || id<=0 || !name || typeof message!=='string') return null;
  const conditions=parseConditions(message); if(!conditions) return null;
  const availability=lines(section(message,'Event Availability Period'));
  const startLine=availability.find(row=>/^Round 1\s*:/i.test(row));
  const leagueLine=availability.find(row=>/^League Selection\s*:/i.test(row));
  const full=parseOfficialWindow(availability[0]);
  const round=parseOfficialWindow(startLine?.replace(/^Round 1\s*:\s*/i,'') || lines(section(message,'Round 1'))[0]);
  const selection=parseOfficialWindow(leagueLine?.replace(/^League Selection\s*:\s*/i,'') || lines(section(message,'League Selection Period'))[0]);
  // A complete event range must agree with the Round 1 start if both exist.
  if (round?.start && full?.start && round.start!==full.start) return null;
  const start=round?.start || full?.start; if(!start) return null;
  const sourcePostedAt=new Date(String(detail.update_at || detail.post_at || '').replace(' ','T')+'Z');
  if (!Number.isFinite(sourcePostedAt.getTime()) || Math.abs(Date.parse(start)-sourcePostedAt.getTime())>40*DAY) return null;
  const end=full?.end;
  if (selection?.start && (Date.parse(selection.start)>Date.parse(start) || Date.parse(start)-Date.parse(selection.start)>14*DAY)) return null;
  return { name, region:'global', ...conditions, start, ...(selection ? {leagueSelection:selection.start}:{}),
    ...(end?{end,scheduleComplete:true}:{scheduleComplete:false}), notice:'https://umamusume.com/news/'+id+'/', sourcePostedAt:sourcePostedAt.toISOString() };
}
function sameCourse(a,b) { return ['track','surface','meters','turn','courseLayout'].every(key=>(a[key] || null)===(b[key] || null)); }
export function mergeOfficialNotices(snapshot, parsed, observedAt = new Date()) {
  if (!validateRuntimeDataset('championsCalendar',snapshot)) throw Error('Invalid confirmed calendar seed');
  const map=new Map(snapshot.editions.map(e=>[e.number,{...e}]));
  for (const item of parsed.filter(Boolean).slice().sort((a,b)=>a.start.localeCompare(b.start)||a.sourcePostedAt.localeCompare(b.sourcePostedAt))) {
    const matches=[...map.values()].filter(e=>e.name.toLowerCase()===item.name.toLowerCase() && Math.abs(Date.parse(e.start)-Date.parse(item.start))<=7*DAY);
    if(matches.length>1) continue; // do not guess edition numbers
    const prior=matches[0];
    if (prior) {
      // Never replace a completed schedule with an older preview on an unchanged date.
      if(prior.sourcePostedAt && prior.sourcePostedAt>item.sourcePostedAt) continue;
      if(prior.end && !item.end && Date.parse(prior.start)===Date.parse(item.start)) continue;
      const next={...prior,...item};
      if(!sameCourse(prior,item)) next.courseId=null;
      if(Date.parse(prior.start)!==Date.parse(item.start)){delete next.estimatedEnd;delete next.estimateSource;if(!item.end)delete next.end;}
      if(item.end){delete next.estimatedEnd;delete next.estimateSource;}
      map.set(prior.number,next); continue;
    }
    const latest=[...map.values()].sort((a,b)=>b.number-a.number)[0];
    const gap=Date.parse(item.start)-Date.parse(latest.start);
    // Future editions only, with a contiguous interval; historical identifiers
    // and JP projections are not silently promoted. Longer gaps are ambiguous.
    if(gap<7*DAY || gap>35*DAY) continue;
    map.set(latest.number+1,{number:latest.number+1,...item});
  }
  const editions=[...map.values()].sort((a,b)=>a.number-b.number);
  if(JSON.stringify(editions)===JSON.stringify(snapshot.editions)) return snapshot;
  const result={schemaVersion:1,region:'Global',updatedAt:observedAt.toISOString(),editions};
  if (!validateRuntimeDataset('championsCalendar',result)) throw Error('Invalid refreshed calendar');
  return result;
}
async function query(fetcher,url,body) {
  const res=await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000),redirect:'error'});
  if(!res.ok)throw Error('Official news HTTP '+res.status);
  const data=await res.json();if(data.response_code!==1)throw Error('Invalid official news response');return data;
}
export async function importOfficialCalendar(seed,fetcher=fetch,now=new Date()) {
  const candidates=new Map();
  // Current news page is enough for normal six-hour updates. Backfill one
  // additional page to survive a missed cycle during a busy release week.
  for(const offset of [0,50]){
    const data=await query(fetcher,OFFICIAL_NEWS_INDEX,{announce_label:1,limit:50,offset});
    if(!Array.isArray(data.information_list))throw Error('Official news list missing');
    for(const item of data.information_list){if(Number.isInteger(item?.announce_id)&&CUPS.test(String(item?.title)))candidates.set(item.announce_id,item);}
    if(data.show_more_button===false || data.information_list.length<50)break;
  }
  // Verify matching detail endpoint for each candidate; ignore older versions
  // only when existing dates/source timestamps prove they are already known.
  const parsed=[];
  for(const [id] of candidates){
    const data=await query(fetcher,OFFICIAL_NEWS_DETAIL,{announce_id:id});
    if(data.detail?.announce_id!==id)throw Error('Official news ID mismatch');
    const notice=parseOfficialNotice(data.detail); if(notice)parsed.push(notice);
  }
  if(!parsed.length)throw Error('No complete Global CM notices parsed; preserve prior snapshot');
  return mergeOfficialNotices(seed,parsed,now);
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const path=new URL('../src/data/champions_calendar.json',import.meta.url);
  const seed=JSON.parse(await readFile(path,'utf8'));
  const updated=await importOfficialCalendar(seed);
  if(updated!==seed){const temp=new URL('../src/data/champions_calendar.json.tmp',import.meta.url);await writeFile(temp,JSON.stringify(updated,null,2)+'\n');await rename(temp,path);}
  console.log('Confirmed Global CM editions:',updated.editions.map(e=>e.number).join(', '));
}