import { describe, it, expect, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { GameRepository } from '../GameRepository';
import { lookupSkillMeta, loadSkillMetaData } from '../skills/classify';
import { fetchPublishedDatasets, RUNTIME_DATA_FILES, validateRuntimeDataset } from '../runtimeData';
import { resolveCmEditions, cmBucket } from '../../data/championsMeetingEditions';
import { getRaceLabEdition, getRaceLabEditions } from '../raceLabFlow';
import { createRuntimeAssets } from '../../../scripts/runtime-data.mjs';

function fixture(name, payload) {
  const raw = JSON.stringify(payload);
  const sha256 = createHash('sha256').update(raw).digest('hex');
  return { name, raw, file: { path: name + '-' + sha256 + '.json', sha256 } };
}
const url = 'https://example.test/carotlabs/';
const reply = (data) => ({ ok: true, json: async () => data, text: async () => JSON.stringify(data) });
const sample = {
  region: 'Global', collectedAt: '2026-12-31T06:00:00Z',
  periods: { '30': { builds: 100 } }
};
describe('runtime snapshots', () => {
  it('publishes validated, versioned assets for every supported dataset', () => {
    const assets = createRuntimeAssets();
    const manifest = JSON.parse(assets['manifest.json']);
    expect(Object.keys(manifest.files)).toEqual(Object.keys(RUNTIME_DATA_FILES));
    for (const [name, file] of Object.entries(manifest.files)) {
      expect(createHash('sha256').update(assets[file.path]).digest('hex')).toBe(file.sha256);
      expect(validateRuntimeDataset(name, JSON.parse(assets[file.path]))).toBe(true);
    }
  });

  it('updates changed datasets only, preserving valid data on invalid response and preventing arbitrary paths', async () => {
    const a = fixture('communitySupportUsage', sample);
    const fetcher = vi.fn(async (path) => path.endsWith('manifest.json')
      ? reply({ schemaVersion: 1, revision: 'a', files: { [a.name]: a.file } })
      : reply(sample));
    const first = await fetchPublishedDatasets(fetcher, null, url);
    expect(first.datasets.communitySupportUsage).toEqual(sample);
    expect(fetcher).toHaveBeenCalledTimes(2);
    const unchanged = await fetchPublishedDatasets(fetcher, first, url);
    expect(unchanged.datasets.communitySupportUsage).toEqual(sample);
    expect(fetcher).toHaveBeenCalledTimes(3);
    const b = fixture('communitySupportUsage', { ...sample, periods: { '90': { builds: 200 } } });
    const malformed = vi.fn(async (path) => path.endsWith('manifest.json')
      ? reply({ schemaVersion: 1, revision: 'b', files: {
          [b.name]: b.file, metaDecks: { path: 'https://foreign.example/data.json', sha256: '0'.repeat(64) }
        } })
      : reply({ invalid: true }));
    const retained = await fetchPublishedDatasets(malformed, first, url);
    expect(retained.datasets.communitySupportUsage).toEqual(sample);
    expect(retained.failed).toContain('communitySupportUsage');
    expect(malformed.mock.calls.every(([path]) => path.startsWith(url))).toBe(true);
    const next = await fetchPublishedDatasets(async (path) => path.endsWith('manifest.json')
      ? reply({ schemaVersion: 1, revision: 'b', files: { [b.name]: b.file } })
      : reply(JSON.parse(b.raw)), first, url);
    expect(next.datasets.communitySupportUsage.periods).toEqual({ '90': { builds: 200 } });
  });

  it('promotes an announced CM into every calendar consumer and rejects bogus projected entries', () => {
    const next = {schemaVersion:1,region:'Global',updatedAt:'2027-01-19T22:00:00Z',editions:[
      {number:25,name:'MILE',region:'global',track:'Hanshin',meters:1600,surface:'Turf',turn:'Right',
      start:'2027-02-20T22:00:00Z',leagueSelection:'2027-02-17T22:00:00Z',estimatedEnd:'2027-02-26T22:00:00Z',
      notice:'https://umamusume.com/news/1300/'},
    ]};
    expect(validateRuntimeDataset('championsCalendar',next)).toBe(true);
    expect(validateRuntimeDataset('championsCalendar',{...next,editions:[{...next.editions[0],region:'jp'}]})).toBe(false);
    expect(validateRuntimeDataset('championsCalendar',{...next,editions:[{...next.editions[0],notice:'https://untrusted.example/news'}]})).toBe(false);
    const list = resolveCmEditions(next);
    const announced=list.find(e=>e.number===25);
    expect(announced).toMatchObject({region:'global',track:'Hanshin',distance:'Mile'});
    expect(cmBucket(announced,Date.parse('2027-02-10T00:00:00Z'))).toBe('upcoming');
    expect(list.filter(e=>e.number===25)).toHaveLength(1);
    expect(list.some(e=>e.number===24 && e.name==='Aries Cup')).toBe(true);
    expect(getRaceLabEdition(25,getRaceLabEditions(next))).toMatchObject({track:'Hanshin',meters:1600,region:'global'});
    expect(resolveCmEditions(null).find(e=>e.number===25).region).toBe('jp');
  });

  it('hydrates cached metadata and events, preserves source identity across snapshots, and prevents lazy skills fallback from overwriting sync', async () => {
    const assets = createRuntimeAssets();
    const manifest = JSON.parse(assets['manifest.json']);
    const initial = Object.fromEntries(['skillMeta', 'supportEvents', 'evolvedSkills', 'communitySupportUsage'].map((name) =>
      [name, JSON.parse(assets[manifest.files[name].path])]));
    const firstId = Object.keys(initial.skillMeta.byId)[0];
    const changedName = 'Runtime skill marker';
    initial.skillMeta.byId[firstId] = { ...initial.skillMeta.byId[firstId], name: changedName };
    initial.skillMeta.byName['runtime skill marker'] = firstId;
    const eventId = '30078';
    initial.supportEvents[eventId].events[0].title = 'Runtime event marker';
    const payload = { synced_supplemental: { schemaVersion: 1, published: { revision: 'cached', datasets: initial,
      files: {} }, skillMeta: null } };
    const repository = new GameRepository({ localStorage: null, syncedStore: { getMany: async () => payload } });
    await repository.init();
    expect(repository.getDataSnapshot('communitySupportUsage')).toEqual(initial.communitySupportUsage);
    expect(repository.getDataSnapshot('unrecognized', 'fallback')).toBe('fallback');
    expect(repository.getSupportCard('card_30078').events[0].title).toBe('Runtime event marker');
    expect(lookupSkillMeta('Runtime skill marker')?.name).toBe(changedName);
    await loadSkillMetaData();
    expect(lookupSkillMeta('Runtime skill marker')?.name).toBe(changedName);
    const old = repository.forkSnapshot();
    const next = repository.forkSnapshot();
    next._syncedCache = { ...payload, synced_supplemental: { ...payload.synced_supplemental, published: {
      ...payload.synced_supplemental.published, datasets: { ...initial, communitySupportUsage: sample } } } };
    next.loadData(next._syncedCache);
    expect(next.getDataSnapshot('communitySupportUsage')).toEqual(sample);
    expect(old.getDataSnapshot('communitySupportUsage')).toEqual(initial.communitySupportUsage);
  });
});
