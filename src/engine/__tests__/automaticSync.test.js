
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { GameRepository, AUTO_HEAVY_SYNC_TTL_MS } from '../GameRepository';
import { createRuntimeAssets } from '../../../scripts/runtime-data.mjs';
import bundledSkills from '../../data/skill_meta.json';

const rawSkills = Object.values(bundledSkills.byId).map(skill => ({
  id: Number(skill.id), name_en: skill.name, rarity: skill.rarityRaw,
  cost: skill.cost, condition_groups: [{ condition: skill.condition.raw || '',
    precondition: skill.condition.groups?.[0]?.precondition || '', effects: skill.effects,
    base_time: skill.duration === -1 ? -1 : (skill.duration || 0) * 10000 }],
}));
const uma = id => ({
  UmaId:id, UmaName:'Remote '+id, UmaNickname:'Fixture', UmaServer:'global', UmaBaseStars:3,
  UmaAptitudes:{Surface:{Turf:'A',Dirt:'G'},Distance:{Short:'A',Mile:'A',Medium:'A',Long:'B'},
    Strategy:{Front:'A',Pace:'A',Late:'B',End:'C'}},
  UmaStatBonuses:{Speed:20,Stamina:0,Power:10,Guts:0,Wit:0},
});
const card = id => ({
  SupportId:id, SupportName:'Remote card '+id, SupportType:'Speed', SupportRarity:'SSR',
  SupportServer:'global', SupportHints:[], SupportEffects:[{id:1,values:Array(11).fill(25)}],
});
const reply = data => ({ ok:true, json:async()=>data, text:async()=>JSON.stringify(data) });
const store = () => {
  const data = {};
  return {
    getMany: vi.fn(async()=>structuredClone(data)),
    setMany: vi.fn(async values=>{Object.assign(data,structuredClone(values));}),
    isUsingIndexedDB: vi.fn(async()=>true),
  };
};
const epoch = Date.parse('2026-12-31T07:00:00Z');
const assets = createRuntimeAssets();
function mockSources() {
  let rev=1, failUmas=false, failCards=false, failSkills=false;
  const liveAssets={...assets};
  const manifest=JSON.parse(assets['manifest.json']);
  const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(async value=>{
    const url=String(value);
    if(url.endsWith('manifest.json')) return reply(manifest);
    const file=url.split('/').at(-1);
    if(liveAssets[file]) return reply(JSON.parse(liveAssets[file]));
    if(url.includes('uma.moe/api/ver')) return reply({app_version:'9.'+rev,resource_version:String(rev)});
    if(url.includes('uma_data.json')) return failUmas?{ok:false,status:503}:reply([uma(888001+rev)]);
    if(url.includes('support_hints.json')) return failCards?{ok:false,status:503}:reply([card(888010+rev)]);
    if(url.includes('supportCards.json')) return reply([{support_id:888010+rev,title_en:'Fixture title'}]);
    if(url.includes('characters.json')) return reply([{card_id:888001+rev,innate_skills:['Fixture skill'],unique_skill:{name_en:'Fixture unique'}}]);
    if(url.includes('skills_all.json')) return failSkills?{ok:false,status:503}:reply(rawSkills);
    return {ok:false,status:404};
  });
  return {
    fetcher, sources({revision=rev,umas=false,cards=false,skills=false}={}){rev=revision;failUmas=umas;failCards=cards;failSkills=skills;},
    newSnapshot(){
      const data={region:'Global',periods:{'30':{builds:999999}}};
      const raw=JSON.stringify(data), sha256=createHash('sha256').update(raw).digest('hex');
      const path='communitySupportUsage-'+sha256+'.json';
      liveAssets[path]=raw;manifest.files.communitySupportUsage={path,sha256};manifest.revision='regression-marker';
      return data;
    }
  };
}
describe('Automatic synchronization',()=>{
  beforeEach(()=>{localStorage.clear();localStorage.setItem('umaoptima_schema_version','1');});
  afterEach(()=>vi.restoreAllMocks());
  it('checks only the manifest on a warm visit, writes metadata only, and forces all sources manually',async()=>{
    const db=store(), repo=new GameRepository({syncedStore:db,localStorage});await repo.init();
    const sources=mockSources();
    const initial=await repo.fetchRemoteUpdates({mode:'auto',now:epoch});
    expect(initial.success).toBe(true);
    expect(initial.coverage).toMatchObject({catalog:'online',skills:'online',published:'published'});
    const initialSync=repo.getMeta().syncedAt;
    sources.fetcher.mockClear();db.setMany.mockClear();
    const warm=await repo.fetchRemoteUpdates({mode:'auto',now:epoch+1000});
    expect(warm.success).toBe(true);
    expect(warm.changed).toBe(false);
    expect(warm.coverage).toMatchObject({catalog:'cached',skills:'cached',published:'published'});
    expect(sources.fetcher.mock.calls.map(([u])=>String(u))).toEqual([expect.stringContaining('manifest.json')]);
    expect(Object.keys(db.setMany.mock.calls[0][0])).toEqual(['synced_meta']);
    expect(repo.getMeta().syncedAt).toBe(initialSync);
    sources.fetcher.mockClear();db.setMany.mockClear();
    await repo.fetchRemoteUpdates({mode:'manual',now:epoch+2000});
    expect(sources.fetcher.mock.calls.map(([u])=>String(u))).toEqual(expect.arrayContaining([
      expect.stringContaining('uma_data.json'),expect.stringContaining('support_hints.json'),expect.stringContaining('skills_all.json')]));
    sources.fetcher.mockClear();
    await repo.fetchRemoteUpdates({mode:'auto',now:epoch+2000+AUTO_HEAVY_SYNC_TTL_MS});
    expect(sources.fetcher.mock.calls.map(([u])=>String(u))).toContainEqual(expect.stringContaining('uma_data.json'));
  });
  it('publishes partial catalogue updates and valid independent datasets without deleting old remote IDs or imported custom items',async()=>{
    const db=store(), repo=new GameRepository({syncedStore:db,localStorage});await repo.init();
    const sources=mockSources();
    await repo.fetchRemoteUpdates({now:epoch});
    localStorage.setItem('umaoptima_owned_umas',JSON.stringify([{umaId:'uma_888002',starUnlock:3,potentialLevel:1}]));
    localStorage.setItem('umaoptima_owned_cards',JSON.stringify([{cardId:'card_888011',uncapLevel:2,cardLevel:40}]));
    const oldInventory=[localStorage.getItem('umaoptima_owned_umas'),localStorage.getItem('umaoptima_owned_cards')];
    sources.sources({revision:2,umas:true,skills:true});
    const newUsage=sources.newSnapshot();
    const fork=repo.forkSnapshot();
    const task=fork.fetchRemoteUpdates({now:epoch+1000});
    repo.importCustomItems({customCards:[{id:'card_custom_concurrent',name:'Imported while syncing'}]});
    const outcome=await task;
    expect(outcome.success).toBe(true);
    expect(outcome.partial).toBe(true);
    expect(outcome.coverage).toMatchObject({catalog:'partial',umas:'retained',cards:'online',skills:'retained',published:'published'});
    expect(fork.getDataSnapshot('communitySupportUsage')).toEqual(newUsage);
    expect(fork.getUma('uma_888002')?.name).toBe('Remote 888002');
    expect(fork.getSupportCard('card_888011')?.name).toBe('Remote card 888011');
    expect(fork.getSupportCard('card_888012')?.name).toBe('Remote card 888012');
    expect(fork.getSupportCard('card_custom_concurrent')?.name).toBe('Imported while syncing');
    expect(fork.getMeta().appVersion).toBe('9.1');
    expect([localStorage.getItem('umaoptima_owned_umas'),localStorage.getItem('umaoptima_owned_cards')]).toEqual(oldInventory);
    expect(outcome.coverage.verifiedAt.umas).toBe(new Date(epoch).toISOString());
    expect(outcome.coverage.verifiedAt.cards).toBe(new Date(epoch+1000).toISOString());
    const other=repo.forkSnapshot();
    expect(await other.adoptNewerStoredSync()).toBe(true);
    other.loadData();
    expect(other.getSupportCard('card_888012')).toBeTruthy();
  });
  it('keeps catalogue and skills on total remote outage, and retries stale requests on reconnection',async()=>{
    const db=store(),repo=new GameRepository({syncedStore:db,localStorage});await repo.init();
    const sources=mockSources();
    await repo.fetchRemoteUpdates({now:epoch});
    const oldMeta=repo.getMeta(), oldCount=repo.getAllSupportCards().length;
    sources.fetcher.mockRejectedValue(new Error('offline'));
    const failed=await repo.fetchRemoteUpdates({mode:'manual',now:epoch+1000});
    expect(failed.success).toBe(false);
    expect(repo.getMeta()).toEqual(oldMeta);
    expect(repo.getAllSupportCards()).toHaveLength(oldCount);
    vi.restoreAllMocks();
    const online=mockSources();online.sources({revision:2});online.fetcher.mockClear();
    const refreshed=await repo.fetchRemoteUpdates({mode:'auto',retry:true,now:epoch+AUTO_HEAVY_SYNC_TTL_MS+1000});
    expect(refreshed.success).toBe(true);
    expect(repo.getSupportCard('card_888012')).toBeTruthy();
  });
});
