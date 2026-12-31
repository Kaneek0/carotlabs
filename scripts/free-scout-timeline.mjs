const UMAS='https://umas.gg/timeline';
const INDEX='https://umamusume.com/api/ajax/pr_info_index?format=json';
const NEWS='https://umamusume.com/news/';
const textOf=html=>String(html).replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;|\u00a0/g,' ').replace(/[\t\r ]+/g,' ');
const time=value=>Date.parse(value);

/** Match only the exact game banner ID and type on the public Global timeline.
 * Absence of a free-pulls badge is not proof of absence of a campaign.
 */
export function parseUmasFreeScouts(html) {
  html=String(html);
  if(html.length>8_000_000 || !/Global game data/i.test(textOf(html)))throw Error('Timeline Global umas.gg não identificada');
  const result=new Map();
  for(const found of html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)){
    const raw=found[1], id=raw.match(/\bsrc=["']\/banner\/(\d{4,7})\.webp["']/i);
    if(!id)continue;
    const type=raw.match(/>\s*(Support|Trainee)\s*<\/span>/i)?.[1]?.toLowerCase();
    if(!type)continue;
    const title=textOf(raw), marker=title.match(/\b(\d{1,3})\s+free pulls\b/i);
    const count=marker?Number(marker[1]):0;
    const estimated=/~\s*estimated\b/i.test(title);
    const key=(type==='support'?'support-':'char-')+id[1];
    const row={status:count>0?(estimated?'estimated':'reported'):'not_listed',
      ...(count>0?{count}:{}), sourceUrl:UMAS, sourceLabel:'umas.gg · Timeline'};
    if(count>400||result.has(key))throw Error('Banner duplicado ou quantidade inválida na fonte');
    result.set(key,row);
  }
  if(result.size<10)throw Error('Estrutura da timeline alterada ou dados incompletos');
  return result;
}

const monthIndex={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
const utc=(h,m,period,month,date,year)=>{
  if(!(month in monthIndex)||+h<1||+h>12||+m>59)return null;
  const n=Date.UTC(+year,monthIndex[month],+date,+h%12+(period==='p'?12:0),+m);
  return Number.isFinite(n)?new Date(n).toISOString().replace('.000Z','Z'):null;
};

/** Official generic daily free Spotlight Scout notices. Do not infer quantities
 * for individual banner changes: daily campaign windows may span multiple scouts.
 */
export function parseOfficialDailyCampaigns(index){
  if(index?.response_code!==1||!Array.isArray(index.information_list))throw Error('Índice oficial inválido');
  const out=[];
  for(const item of index.information_list){
    if(!Number.isInteger(item?.announce_id)||typeof item.message!=='string')continue;
    const body=textOf(item.message);
    for(const m of body.matchAll(/Daily Free(?: 10x)? Scout event (?:has begun|is underway|will begin)[\s\S]{0,2200}?Availability Period\s*•\s*(Spotlight Support Card Scout|Spotlight Pretty Derby Scout)\s*(\d{1,2}):(\d{2})\s*([ap])\.m\.,?\s*([A-Z][a-z]{2})\s+(\d{1,2})(?:,\s*(\d{4}))?\s*[–—-]\s*(\d{1,2}):(\d{2})\s*([ap])\.m\.,?\s*([A-Z][a-z]{2})\s+(\d{1,2}),?\s*(\d{4})\s*\(UTC\)/gi)){
      const yr=m[7]||(+m[13]-(monthIndex[m[5]]>monthIndex[m[11]]?1:0));
      const start=utc(m[2],m[3],m[4].toLowerCase(),m[5],m[6],yr);
      const end=utc(m[8],m[9],m[10].toLowerCase(),m[11],m[12],m[13]);
      if(!start||!end||time(end)<=time(start))continue;
      out.push({type:m[1].toLowerCase().includes('support')?'support':'char',start,end,
        reset:/new (?:applicable )?Spotlight Scout is released/i.test(body),sourceUrl:NEWS+item.announce_id+'/'});
    }
  }
  // Official campaign row itself can carry its explicitly announced total.
  for(const item of index.information_list){
    const total=typeof item?.title==='string' && item.title.match(/(?:Up to )?(\d{1,3})\s+free scouts!?\s+Daily Free/i);
    if(total&&Number(total[1])>0&&Number(total[1])<=400&&Number.isInteger(item.announce_id)){
      out.push({campaignId:'news-'+item.announce_id,count:Number(total[1]),sourceUrl:NEWS+item.announce_id+'/'});
    }
  }
  return out;
}

export function joinFreeScouts(data,{umas=new Map(),campaigns=[],previous=null}={}){
  const priorRows=new Map((previous?.events||[]).map(e=>[e.id,e]));
  for(const event of data.events){
    if(event.category!=='banner')continue;
    const exact=event.id.match(/^(char|support)-\d+$/);
    const row=umas.get(event.id);
    if(row)event.freeScouts={...row,status:row.count && event.status==='estimated'?'estimated':row.status};
    else if(priorRows.get(event.id)?.freeScouts){
      const prior=priorRows.get(event.id).freeScouts;
      if(event.status!=='estimated'||prior.status!=='campaign')event.freeScouts={...prior,status:event.status==='estimated'&&prior.count?'estimated':prior.status};
    }
    const campaignTotal=campaigns.find(c=>c.campaignId===event.id);
    if(campaignTotal && event.status==='confirmed') event.freeScouts={status:'reported',count:campaignTotal.count,sourceUrl:campaignTotal.sourceUrl,sourceLabel:'Cygames · anúncio oficial'};
    // Generic official campaign: only use for an announced Spotlight banner
    // of the matching category released during the campaign. Never assert a
    // per-banner number from a multi-banner daily allowance.
    if(exact&&event.status==='confirmed'&&event.sourceUrl?.startsWith(NEWS)&&(!event.freeScouts?.count)){
      const matching=campaigns.filter(c=>c.type===exact[1]&&time(event.start)>=time(c.start)&&time(event.start)<time(c.end)&&
        (time(event.start)===time(c.start)||c.reset));
      const c=matching.sort((a,b)=>time(b.start)-time(a.start))[0];
      if(c){
        const end=event.end&&time(event.end)<time(c.end)?event.end:c.end;
        if(time(end)>time(event.start))event.freeScouts={status:'campaign',start:event.start,end,
          sourceUrl:c.sourceUrl,sourceLabel:'Cygames · campanha de tiros grátis'};
      }
    }
  }
  return data;
}

export async function enrichFreeScouts(data,fetcher,previous=null){
  const [u,o]=await Promise.allSettled([
    fetcher(UMAS).then(r=>r.text()).then(parseUmasFreeScouts),
    fetcher(INDEX,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({announce_label:1,limit:100,offset:0})})
      .then(r=>r.json()).then(parseOfficialDailyCampaigns),
  ]);
  if(u.status==='rejected')console.warn('Tiros grátis (umas.gg): preservando informações anteriores.');
  if(o.status==='rejected')console.warn('Campanhas oficiais indisponíveis; mantendo informações anteriores.');
  return joinFreeScouts(data,{umas:u.status==='fulfilled'?u.value:new Map(),campaigns:o.status==='fulfilled'?o.value:[],previous});
}
