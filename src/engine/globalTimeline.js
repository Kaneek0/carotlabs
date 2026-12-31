import { resolveCmEditions } from '../data/championsMeetingEditions';
import { validateRuntimeDataset } from './runtimeData';

const zone = 'America/Sao_Paulo';
const dateOnly = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const dateFormatter = new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',year:'numeric',timeZone:zone});
const timeFormatter = new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:zone});
const monthFormatter = new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:zone});
export const timelineDate = (value, withTime = true) => {
  if (!value) return 'Sem data';
  const date = new Date(dateOnly(value) ? value + 'T12:00:00Z' : value);
  if (!Number.isFinite(+date)) return 'Sem data';
  return dateFormatter.format(date) + (!dateOnly(value) && withTime ? ' · ' + timeFormatter.format(date) : '');
};
const timestamp = (value, end=false) => value ? Date.parse(dateOnly(value) ? value + (end ? 'T23:59:59-03:00' : 'T00:00:00-03:00') : value) : NaN;
export const timelineMonth = event => {
  const date=timestamp(event.start || event.estimatedStart);
  return Number.isFinite(date) ? monthFormatter.format(date) : 'Sem data definida';
};
export function timelinePhase(event, now=Date.now()) {
  const start=timestamp(event.start || event.estimatedStart);
  const end=timestamp(event.end || event.estimatedEnd,true);
  const latest=timestamp(event.estimatedStartLatest,true);
  if (!Number.isFinite(start)) return 'undated';
  if (event.status==='estimated') {
    return now <= (Number.isFinite(end) ? end : Number.isFinite(latest) ? latest : start+86400000) ? 'upcoming' : 'history';
  }
  if (now < start) return 'upcoming';
  if (Number.isFinite(end)) return now <= end ? 'current' : 'history';
  // With no published end, only treat the start date as an active notice.
  return now <= start+86400000 ? 'current' : 'history';
}
export function resolveGlobalTimeline(snapshot, calendar) {
  const editions=resolveCmEditions(calendar);
  const events=validateRuntimeDataset('globalTimeline',snapshot) ? snapshot.events : [];
  const known=new Map(editions.filter(e=>e.region==='global' && e.start).map(e=>[e.number,e]));
  const isKnownCm=e=> {
    if (e.category!=='champions_meeting') return false;
    if (Number.isInteger(e.cmNumber)) return known.has(e.cmNumber);
    const time=timestamp(e.start || e.estimatedStart);
    return [...known.values()].some(cm=>e.name.toLowerCase().includes(cm.name.toLowerCase()) &&
      Math.abs(time-Date.parse(cm.start))<8*86400000);
  };
  const merged=events.filter(e=>!isKnownCm(e));
  for(const edition of known.values()) {
    // Archived editions are available in the dedicated page. Keep a rolling
    // calendar history instead of duplicating years of historical races.
    if(edition.number<23) continue;
    const original = events.find(e=>e.category==='champions_meeting' && e.status==='confirmed' &&
      (e.cmNumber===edition.number || e.name.toLowerCase().includes(edition.name.toLowerCase()) &&
        Math.abs(timestamp(e.start)-Date.parse(edition.start))<8*86400000));
    merged.push({id:'cm-'+edition.number,category:'champions_meeting',cmNumber:edition.number,
      name:'CM '+edition.number+' · '+edition.name,status:'confirmed',
      start:edition.leagueSelection || edition.start,roundOne:edition.start,leagueSelection:edition.leagueSelection,
      ...(edition.end ? {end:edition.end} : {estimatedEnd:edition.estimatedEnd}),
      summary:edition.track+' · '+edition.meters+' m · '+edition.surface+' · '+edition.distance,
      sourceLabel:edition.notice?'Aviso oficial Cygames':'Calendário Global · Uma Musume Hub',
      sourceUrl:edition.notice||edition.mapUrl,
      ...(original?.imageUrl ? {imageUrl:original.imageUrl,imageKind:original.imageKind} : {})});
  }
  return merged.sort((a,b)=>timestamp(a.start||a.estimatedStart)-timestamp(b.start||b.estimatedStart)||a.name.localeCompare(b.name));
}


// Numbers are total listed for the banner/campaign, not the viewer's remaining pulls.
export function describeFreeScouts(event, now=Date.now()) {
  if (event?.category!=='banner') return null;
  const info=event.freeScouts;
  if (!info) return {label:'Tiros grátis: não informado',tone:'neutral'};
  if (info.status==='reported' || info.status==='estimated') {
    const expired=event.end && Date.parse(event.end)<now;
    const approx=info.status==='estimated' || event.status==='estimated';
    return {label:(approx?'≈ ':'')+info.count+' '+(info.count===1?'tiro grátis':'tiros grátis')+(expired?' · encerrado':approx?' · previsto':''),
      tone:approx?'warning':expired?'neutral':'positive', sourceUrl:info.sourceUrl,
      title:approx?'Previsão baseada na timeline do umas.gg; não é anúncio oficial.':(info.sourceUrl?.includes('umamusume.com')?'Total máximo anunciado pela Cygames, não quantidade restante.':'Total registrado na timeline Global do umas.gg, não quantidade restante.')};
  }
  if (info.status==='campaign') {
    const expired=Date.parse(info.end)<now;
    return {label:expired?'Tiros grátis encerrados em '+timelineDate(info.end,false):'Tiros grátis até '+timelineDate(info.end,false),
      tone:expired?'neutral':'positive',sourceUrl:info.sourceUrl,title:'Período confirmado da campanha de tiros diários; quantidade por banner não detalhada.'};
  }
  return {label:'Sem tiros grátis listados',tone:'neutral',sourceUrl:info.sourceUrl,title:'O banner foi encontrado no umas.gg, mas a fonte não lista tiros grátis. Novas campanhas podem ser anunciadas.'};
}
