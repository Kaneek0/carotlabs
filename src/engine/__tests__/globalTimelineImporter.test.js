import { describe,it,expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseHubCalendar, projectTimeline, importTimeline, officialTimes, imageForEvent, officialBannerImage } from '../../../scripts/import-global-timeline.mjs';
import data from '../../data/global_timeline.json';

function encodeFixture(value) {
  const table = [];
  function add(node) {
    const i = table.push(null) - 1;
    table[i] = Array.isArray(node) ? node.map(add) : node && typeof node === 'object' ? Object.fromEntries(Object.entries(node).map(([k,v]) => [k,add(v)])) : node;
    return i;
  }
  add({ 'db-events': value });
  return '<script id="__NUXT_DATA__">'+JSON.stringify(table)+'</script>';
}
const unix = s=>Date.parse(s)/1000;
const date=unix('2027-01-07T22:00:00Z');
const fixture = () => ({
  generated:'2026-12-31T02:56:30Z', refs:{card:{},support:{}},
  events:[
    ...Array.from({length:20},(_,i)=>({id:'char-'+i,kind:'char',name:{en:'Scout '+i},g:{status:'estimated',by:['pace'],lo:date,hi:date+86400},jp:{start:date-86400*200}})),
    {id:'cm-24',kind:'cm',cup:24,name:{en:'Aries Cup'},news:1237,g:{status:'confirmed',by:['official'],start:date,league:date-86400*3,end_est:date+86400*6}},
    {id:'cm-25',kind:'cm',cup:25,name:{en:'MILE'},g:{status:'estimated',by:['pace','community'],lo:date+20*86400,hi:date+20*86400,est:{pace:date+23*86400,community_league:date+20*86400}}},
    {id:'jp-only',kind:'char',name:{en:'JP'},jp:{status:'confirmed',start:date}}
  ]
});
describe('Global timeline importer',()=>{
  it('decodes public table data without executing scripts',()=>{
    const decoded=parseHubCalendar(encodeFixture(fixture()));
    expect(decoded.events).toHaveLength(23);
    expect(decoded.generated).toBe('2026-12-31T02:56:30Z');
    expect(()=>parseHubCalendar('<script>throw Error()</script>')).toThrow();
  });
  it('keeps Global-only dates and separate CM league selection, start range and estimated end',()=>{
    const rows=projectTimeline(fixture()).events;
    const banner=rows.find(x=>x.id==='char-0');
    expect(banner).toMatchObject({status:'estimated',estimatedStart:'2027-01-07',estimatedStartLatest:'2027-01-08'});
    expect(banner.start).toBeUndefined();
    expect(rows.find(x=>x.id==='jp-only')).toBeUndefined();
    const cm=rows.find(x=>x.id==='cm-24');
    expect(cm).toMatchObject({cmNumber:24,start:'2027-01-07T22:00:00Z',leagueSelection:'2027-01-04T22:00:00Z',estimatedEnd:'2027-01-13T22:00:00Z'});
    expect(cm.end).toBeUndefined();
    expect(rows.find(x=>x.id==='cm-25')).toMatchObject({estimatedStart:'2027-01-30',estimatedLeagueSelection:'2027-01-27'});
  });
  it('recognizes official UTC dates and preserves previous snapshot on source failure',async()=>{
    expect(officialTimes('10:00 p.m., Jan 7, 2027')).toContain('2027-01-07T22:00:00Z');
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'calendar-test-'));
    const target=path.join(dir,'data.json');
    const old=JSON.stringify(data);
    try {fs.writeFileSync(target,old);
      await expect(importTimeline({target,fetcher:async()=>{throw Error('network');}})).rejects.toThrow('network');
      expect(fs.readFileSync(target,'utf8')).toBe(old);
    } finally {fs.unlinkSync(target);fs.rmdirSync(dir);}
  });
  it('distinguishes Global announced art from illustrations and rejects unrelated image URLs',()=>{
    const event={news:1253,g:{by:['official']},img:{official:'/img/events/news/1253.webp',banner:'/img/events/scout/30156.webp'}};
    expect(imageForEvent(event,'confirmed')).toEqual({imageKind:'official',imageUrl:'https://mihonostudios.com/img/events/news/1253.webp'});
    expect(imageForEvent(event,'estimated')).toEqual({imageKind:'illustrative',imageUrl:'https://mihonostudios.com/img/events/scout/30156.webp'});
    expect(imageForEvent({...event,img:{banner:'https://untrusted.example/a.webp'}},'estimated')).toEqual({});
    expect(imageForEvent({...event,img:{official:'/img/events/news/1234.webp'}},'confirmed')).toEqual({});
    const url='https://assets-webview-umamusume-en.akamaized.net/contents/assets/images/uploads/Header/gacha_banner_30156_L1798408800.png?c=20261119005905';
    expect(officialBannerImage('<img src="'+url+'">','char-30156')).toBe(url);
    expect(officialBannerImage('<img src="'+url+'">','support-30157')).toBeNull();
    expect(officialBannerImage('<img src="'+url.replace('akamaized.net','example.com')+'">','char-30156')).toBeNull();
    expect(data.events.filter(x=>x.category==='banner').every(x=>x.imageUrl)).toBe(true);
    expect(data.events.filter(x=>x.status==='estimated'&&x.imageUrl).every(x=>x.imageKind==='illustrative')).toBe(true);
  });
  it('seed includes verified announcements and estimates with source links',()=>{
    expect(data.region).toBe('Global');
    expect(data.events.length).toBeGreaterThan(20);
    expect(data.events.find(x=>x.id==='cm-24')).toMatchObject({status:'confirmed',cmNumber:24,sourceUrl:'https://umamusume.com/news/1237/'});
    expect(data.events.some(x=>x.category==='banner'&&x.status==='estimated')).toBe(true);
    expect(data.events.every(x=>['umamusume.com','mihonostudios.com'].includes(new URL(x.sourceUrl).host))).toBe(true);
  });
});