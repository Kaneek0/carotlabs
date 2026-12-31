import { describe, expect, it } from 'vitest';
import { resolveGlobalTimeline, timelineDate, timelinePhase } from '../globalTimeline';
import { validateRuntimeDataset } from '../runtimeData';
const sourceUrl='https://mihonostudios.com/database/events';
const fixture={schemaVersion:1,region:'Global',updatedAt:'2026-12-31T07:00:00Z',events:[
  {id:'confirmed-banner',name:'Banner confirmado',category:'banner',status:'confirmed',start:'2026-12-27T22:00:00Z',end:'2027-01-08T21:59:00Z',sourceUrl,sourceLabel:'Dados Global'},
  {id:'estimated-banner',name:'Banner estimado',category:'banner',status:'estimated',estimatedStart:'2027-01-04',estimatedStartLatest:'2027-01-05',sourceUrl,sourceLabel:'Estimativa da comunidade'},
  {id:'cm-copy',name:'Aries Cup',cmNumber:24,category:'champions_meeting',status:'confirmed',start:'2027-01-07T22:00:00Z',sourceUrl,sourceLabel:'Dados Global',imageUrl:'https://mihonostudios.com/example.png',imageKind:'official'},
  {id:'cm-forecast',name:'MILE',cmNumber:25,category:'champions_meeting',status:'estimated',estimatedStart:'2027-02-22',sourceUrl,sourceLabel:'Estimativa comunidade'},
]};
describe('Global timeline',()=>{
  it('preserves confirmed dates and keeps estimates separate, merging CM without duplicates',()=>{
    expect(validateRuntimeDataset('globalTimeline',fixture)).toBe(true);
    const all=resolveGlobalTimeline(fixture,null);
    expect(all.filter(e=>e.cmNumber===24)).toHaveLength(1);
    expect(all.find(e=>e.cmNumber===24)).toMatchObject({start:'2027-01-04T22:00:00Z',roundOne:'2027-01-07T22:00:00Z',status:'confirmed',imageKind:'official'});
    expect(all.find(e=>e.cmNumber===25)?.status).toBe('estimated');
    expect(timelinePhase(all.find(e=>e.id==='confirmed-banner'),Date.parse('2026-12-31T12:00Z'))).toBe('current');
    expect(timelinePhase(all.find(e=>e.id==='estimated-banner'),Date.parse('2027-01-04T15:00Z'))).toBe('upcoming');
    expect(timelineDate('2027-01-04')).toMatch(/^04/);
    expect(timelineDate('2027-01-04T22:00:00Z')).toContain('19:00');
  });
  it('rejects false confirmations and unsafe links',()=>{
    expect(validateRuntimeDataset('globalTimeline',{...fixture,events:[{...fixture.events[1],status:'confirmed'}]})).toBe(false);
    expect(validateRuntimeDataset('globalTimeline',{...fixture,events:[{...fixture.events[0],sourceUrl:'javascript:alert(1)'}]})).toBe(false);
    expect(validateRuntimeDataset('globalTimeline',{...fixture,events:[{...fixture.events[1],imageUrl:'https://mihonostudios.com/example.png',imageKind:'official'}]})).toBe(false);
    expect(validateRuntimeDataset('globalTimeline',{...fixture,events:[{...fixture.events[1],imageUrl:'https://untrusted.example/example.png',imageKind:'illustrative'}]})).toBe(false);
  });
  it('retains the verified calendar if the event feed fails',()=>{
    expect(resolveGlobalTimeline({invalid:true},null).find(e=>e.cmNumber===24)).toBeTruthy();
  });
});
