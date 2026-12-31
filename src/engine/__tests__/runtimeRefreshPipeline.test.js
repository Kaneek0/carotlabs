import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { refreshRuntimeData, loadPublishedSnapshots, rollingTerms, isNonRegressing } from '../../../scripts/refresh-runtime-data.mjs';
import { parseOfficialWindow, parseOfficialNotice, mergeOfficialNotices, importOfficialCalendar, OFFICIAL_NEWS_DETAIL } from '../../../scripts/import-champions-calendar.mjs';
import seedCalendar from '../../data/champions_calendar.json';

const raw = data => JSON.stringify(data);
const checksum = data => createHash('sha256').update(data).digest('hex');
const community = updated => ({region:'Global',periods:{30:{all:{updated}}}});
function memoryStore(initial){
  const values=new Map(Object.entries(initial).map(([key,data])=>[key,raw(data)]));
  return { values, async read(name){return values.get(name);}, async write(name,value){values.set(name,value);}, data(name){return JSON.parse(values.get(name));} };
}
function mockPublished(entries){
  const files=Object.fromEntries(Object.entries(entries).map(([name,data])=>{const sha256=checksum(raw(data));return [name,{path:`${name}-${sha256}.json`,sha256}];}));
  return async url=>{
    const path=new URL(url).pathname.split('/').at(-1);
    if(path==='manifest.json')return {ok:true,json:async()=>({schemaVersion:1,files})};
    const found=Object.entries(files).find(([,item])=>item.path===path);
    return found?{ok:true,text:async()=>raw(entries[found[0]])}:{ok:false,status:404};
  };
}
const spec={name:'communitySupportUsage',script:'mock'};
const old=community('2026-12-01T00:00:00Z');
const published=community('2026-12-15T00:00:00Z');
const fresh=community('2026-12-31T00:00:00Z');
const logged=()=>{};

describe('Scheduled runtime refresh',()=>{
  it('computes six calendar Mondays and previous completed week in UTC',()=>{
    expect(rollingTerms(new Date('2026-12-28T02:00:00Z'))).toEqual(['20261228','20261221','20261214','20261207','20261130','20261123']);
    expect(rollingTerms(new Date('2027-01-04T00:00:00Z'),false,1)).toEqual(['20261228']);
  });
  it('restores previous published bytes when an importer writes invalid data and fails',async()=>{
    const store=memoryStore({communitySupportUsage:old});
    const result=await refreshRuntimeData({store,specs:[spec],fetcher:mockPublished({communitySupportUsage:published}),log:logged,runner:async()=>{await store.write(spec.name,'broken');throw Error('Network');}});
    expect(result[0].status).toBe('retained');expect(store.data(spec.name)).toEqual(published);
  });
  it('does not publish a stale but syntactically valid refresh',async()=>{
    const store=memoryStore({communitySupportUsage:old});
    const result=await refreshRuntimeData({store,specs:[spec],fetcher:mockPublished({communitySupportUsage:published}),log:logged,runner:async()=>{await store.write(spec.name,raw(old));}});
    expect(result[0].status).toBe('retained');expect(store.data(spec.name)).toEqual(published);
  });
  it('publishes newer validated source when available',async()=>{
    const store=memoryStore({communitySupportUsage:old});
    const result=await refreshRuntimeData({store,specs:[spec],fetcher:mockPublished({communitySupportUsage:published}),log:logged,runner:async()=>{await store.write(spec.name,raw(fresh));}});
    expect(result[0].status).toBe('updated');expect(store.data(spec.name)).toEqual(fresh);
  });
  it('retains bundled valid data on first release, but refuses unsafe rollback when prior is unreachable',async()=>{
    const store=memoryStore({communitySupportUsage:old});const runner=async()=>{throw Error('offline');};
    await expect(refreshRuntimeData({store,specs:[spec],fetcher:async()=>({ok:false,status:404}),log:logged,runner})).resolves.toEqual([{name:spec.name,status:'retained',reason:'offline'}]);
    await expect(refreshRuntimeData({store,specs:[spec],fetcher:async()=>{throw Error('offline');},log:logged,runner})).rejects.toThrow('leave Pages unchanged');
    expect(store.data(spec.name)).toEqual(old);
  });
  it('rejects tampered published bytes or a path outside their manifest identity',async()=>{
    const a=await loadPublishedSnapshots(async url=>url.endsWith('manifest.json')?{ok:true,json:async()=>({schemaVersion:1,files:{communitySupportUsage:{sha256:checksum(raw(old)),path:'../outside.json'}}})}:{ok:true,text:async()=>raw(old)},[spec.name]);
    expect(a.failedNames).toEqual([spec.name]);
    const good=mockPublished({communitySupportUsage:published});
    const b=await loadPublishedSnapshots(async url=>url.endsWith('manifest.json')?good(url):{ok:true,text:async()=>raw(fresh)},[spec.name]);
    expect(b.failedNames).toEqual([spec.name]);
  });
  it('retries with six complete weeks if the newest week is not stable',async()=>{
    const now=new Date('2026-12-31T07:00:00Z');
    const name='teamTrialsDeckUsage';
    const dataset=terms=>({region:'Global',weeks:terms.map(t=>({term:t.slice(0,4)+'-'+t.slice(4,6)+'-'+t.slice(6),capturedAt:'2026-12-31T06:00:00Z'})),uniqueBuilds:1,groups:{example:{builds:1,cards:[],ratios:[],decks:[]}}});
    const store=memoryStore({[name]:dataset(['20261214','20261207','20261130','20261123','20261116','20261109'])});
    const calls=[];
    const results=await refreshRuntimeData({store,specs:[{name,script:'mock',terms:'rolling'}],now,fetcher:async()=>({ok:false,status:404}),log:logged,runner:async(_spec,terms)=>{
      calls.push(terms); if(calls.length===1)throw Error('current week unstable');
      await store.write(name,raw(dataset(terms)));
    }});
    expect(calls).toEqual([rollingTerms(now,true),rollingTerms(now,false)]);expect(results[0].status).toBe('updated');
    expect(store.data(name).weeks[0].term).toBe('2026-12-21');
  });
  it('rejects older or narrower rolling samples',()=>{
    const dataset=(term,count)=>({weeks:Array.from({length:count},()=>({term,capturedAt:term+'T22:00:00Z'}))});
    expect(isNonRegressing('teamTrialsDeckUsage',dataset('2026-12-21',6),dataset('2026-12-28',6))).toBe(false);
    expect(isNonRegressing('teamTrialsGlobalUsage',dataset('2027-01-04',1),dataset('2026-12-28',6))).toBe(false);
    expect(isNonRegressing('teamTrialsDeckUsage',dataset('2027-01-04',6),dataset('2026-12-28',6))).toBe(true);
  });
});

const header=(heading)=>`<h2 class="heading"> ${heading}</h2>`;
const conditions='Kyoto / Turf / 3,200m (Long) / Right-Handed / Outer / Spring / Sunny / Firm / Afternoon';
function preview({name='Aries Cup',start='Jan 7, 2027',selection='Jan 4, 2027',posted='2026-12-25 22:00:00',race=conditions,id=1237}={}){
  return { announce_id:id,title:`The race event Champions Meeting: ${name} is coming!`,post_at:posted,
    message:header('Event Availability Period')+`League Selection: From 10:00 p.m., ${selection} (UTC)<br>Round 1: From 10:00 p.m., ${start} (UTC)<br>`+header('Race Conditions')+race+'<br>'+header('Important Information') };
}
function fullSchedule(){return {...preview({posted:'2027-01-04 22:00:00',id:1400}),message:header('Event Availability Period')+`10:00 p.m., Jan 7-9:59 p.m., Jan 13, 2027 (UTC)<br><h3>League Selection Period</h3>10:00 p.m., Jan 4-9:59 p.m., Jan 11, 2027 (UTC)<br><h3>Round 1</h3>10:00 p.m., Jan 7-9:59 p.m., Jan 9, 2027 (UTC)<br>`+header('Race Conditions')+conditions};}

describe('Official Global CM announcements',()=>{
  it('parses official preview and keeps an estimated finish distinct from confirmed dates',()=>{
    const parsed=parseOfficialNotice(preview());expect(parsed).toMatchObject({name:'Aries Cup',start:'2027-01-07T22:00:00.000Z',leagueSelection:'2027-01-04T22:00:00.000Z',scheduleComplete:false,meters:3200,courseLayout:'Outer'});
    expect(parsed.end).toBeUndefined();
    const result=mergeOfficialNotices(seedCalendar,[parsed],new Date('2026-12-31T07:30:00Z'));
    const event=result.editions.find(c=>c.number===24);expect(event.estimatedEnd).toBe('2027-01-13T21:59:00Z');expect(event.end).toBeUndefined();
  });
  it('uses explicitly announced end and never overwrites it with an older preview',()=>{
    const parsed=parseOfficialNotice(fullSchedule());expect(parsed.end).toBe('2027-01-13T21:59:00.000Z');
    const updated=mergeOfficialNotices(seedCalendar,[parsed],new Date('2027-01-04T22:01:00Z'));
    const event=updated.editions.find(c=>c.number===24);expect(event.scheduleComplete).toBe(true);expect(event.estimatedEnd).toBeUndefined();
    const oldAgain=mergeOfficialNotices(updated,[parseOfficialNotice(preview())]);expect(oldAgain).toEqual(updated);
  });
  it('handles year rollover and rejects malformed, non-UTC, or ambiguous dates',()=>{
    expect(parseOfficialWindow('10:00 p.m., Dec 29-9:59 p.m., Jan 4, 2027 (UTC)')).toEqual({start:'2026-12-29T22:00:00.000Z',end:'2027-01-04T21:59:00.000Z'});
    expect(parseOfficialWindow('10:00 p.m., Feb 30, 2027 (UTC)')).toBeNull();
    expect(parseOfficialWindow('10:00 p.m., Jan 4, 2027')).toBeNull();
    expect(parseOfficialNotice(preview({race:'projected Kyoto'}))).toBeNull();
  });
  it('adds a sequential confirmed new edition but not ambiguous long gaps or previous dates',()=>{
    const next=parseOfficialNotice(preview({name:'MILE',start:'Jan 28, 2027',selection:'Jan 25, 2027',posted:'2027-01-21 22:00:00',id:1500,race:'Tokyo / Turf / 1,600m (Mile) / Left-Handed / Spring / Sunny / Firm'}));
    const result=mergeOfficialNotices(seedCalendar,[next]);expect(result.editions.at(-1)).toMatchObject({number:25,name:'MILE',region:'global'});
    const ambiguous={...next,start:'2027-05-08T22:00:00Z'};
    expect(mergeOfficialNotices(seedCalendar,[ambiguous])).toEqual(seedCalendar);
  });
  it('queries public official news and checks details, never using forecast date data',async()=>{
    const source=preview();const requests=[];
    const result=await importOfficialCalendar(seedCalendar,async(url,opts)=>{
      requests.push({url,body:JSON.parse(opts.body),method:opts.method});
      return {ok:true,json:async()=>url===OFFICIAL_NEWS_DETAIL?{response_code:1,detail:source}:{response_code:1,information_list:[source],show_more_button:false}};
    });
    expect(requests.map(r=>r.method)).toEqual(['POST','POST']);expect(requests[1].body.announce_id).toBe(1237);
    expect(result.editions.find(c=>c.number===24)?.notice).toBe('https://umamusume.com/news/1237/');
    await expect(importOfficialCalendar(seedCalendar,async()=>({ok:true,json:async()=>({response_code:1,information_list:[],show_more_button:false})}))).rejects.toThrow('No complete');
  });
});