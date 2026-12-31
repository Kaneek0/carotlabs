import { describe, it, expect } from 'vitest';
import { parseUmasFreeScouts, parseOfficialDailyCampaigns, joinFreeScouts } from '../../../scripts/free-scout-timeline.mjs';
import { describeFreeScouts } from '../globalTimeline';
const card=(id,type,marker='',estimated=false)=>`<article><img src="/banner/${id}.webp"><span>${type}</span>${estimated?'~ estimated':''}<div>${marker}</div></article>`;
const html='Global game data to Dec 20 '+Array.from({length:11},(_,i)=>card(30151+i,i===1?'Trainee':'Support',i===0?'120 free pulls':i===10?'80 free pulls':'',i===10)).join('');
const official={response_code:1,information_list:[{announce_id:1230,title:'Celebration',message:'As of 10:00 p.m., Dec 20, 2026 (UTC), a Daily Free Scout event is underway!<br>Availability Period<br>• Spotlight Support Card Scout<br>10:00 p.m., Dec 20–9:59 p.m., Dec 29, 2026 (UTC)<br>If a new applicable Spotlight Scout is released during the event, your free scout will be reset.'},{announce_id:1190,title:'Up to 120 free scouts! Daily Free 10x Scout has begun!',message:'Official'}]};
describe('Free scout sources',()=>{
 it('uses exact banner ID and type; absence is only not listed',()=>{
   const rows=parseUmasFreeScouts(html);
   expect(rows.get('support-30151')).toMatchObject({status:'reported',count:120});
   expect(rows.get('char-30152')).toMatchObject({status:'not_listed'});
   expect(rows.get('support-30161')).toMatchObject({status:'estimated',count:80});
   expect(rows.get('support-30152')).toBeUndefined();
   expect(()=>parseUmasFreeScouts('<html>no timeline</html>')).toThrow();
 });
 it('does not promote an estimate; uses official daily scope without inventing per-banner counts',()=>{
   const campaigns=parseOfficialDailyCampaigns(official);
   expect(campaigns.find(c=>c.type==='support')).toMatchObject({start:'2026-12-20T22:00:00Z',end:'2026-12-29T21:59:00Z',reset:true});
   const data={events:[
    {id:'support-30157',category:'banner',status:'confirmed',start:'2026-12-27T22:00:00Z',end:'2027-01-08T21:59:00Z',sourceUrl:'https://umamusume.com/news/1253/'},
    {id:'char-30157',category:'banner',status:'confirmed',start:'2026-12-27T22:00:00Z',sourceUrl:'https://umamusume.com/news/1253/'},
    {id:'support-30151',category:'banner',status:'estimated'},
    {id:'news-1190',category:'banner',status:'confirmed'}
   ]};
   joinFreeScouts(data,{umas:parseUmasFreeScouts(html),campaigns});
   const [support,trainee,estimate,total]=data.events;
   expect(support.freeScouts).toMatchObject({status:'campaign',end:'2026-12-29T21:59:00Z'});
   expect(support.freeScouts.count).toBeUndefined();
   expect(trainee.freeScouts).toBeUndefined();
   expect(estimate.freeScouts.status).toBe('estimated');
   expect(total.freeScouts).toMatchObject({count:120,sourceUrl:'https://umamusume.com/news/1190/'});
   expect(describeFreeScouts(support,Date.parse('2026-12-31T07:00:00Z')).label).toContain('encerrados');
   expect(describeFreeScouts(estimate).label).toContain('≈ 120');
 });
 it('retains previously valid labels on missing source data and never assumes no free pulls',()=>{
   const row={id:'char-30152',category:'banner',status:'confirmed'};
   const previous={events:[{...row,freeScouts:{status:'reported',count:10,sourceUrl:'https://umas.gg/timeline',sourceLabel:'umas.gg'}}]};
   const data=joinFreeScouts({events:[row,{id:'unknown',category:'banner',status:'confirmed'}]},{previous});
   expect(data.events[0].freeScouts.count).toBe(10);
   expect(describeFreeScouts(data.events[1]).label).toContain('não informado');
 });
});
