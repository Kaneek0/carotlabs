// Schema shared by browser and build-time publisher. Only trusted, same-origin
// published datasets are accepted; no cross-origin proxy or scrape is involved.
export const RUNTIME_DATA_FILES = Object.freeze({
  skillMeta: 'skill_meta.json',
  supportEvents: 'support_events_data.json',
  evolvedSkills: 'evolved_skills_data.json',
  teamTrialsDeckUsage: 'team_trials_deck_usage.json',
  teamTrialsParentUsage: 'team_trials_parent_usage.json',
  communitySupportUsage: 'community_support_usage.json',
  teamTrialsGlobalUsage: 'team_trials_global_usage.json',
  metaDecks: 'meta_decks.json',
  championsCalendar: 'champions_calendar.json',
  globalTimeline: 'global_timeline.json',
});
export const RUNTIME_SCHEMA = 1;
const record = (value) => value && typeof value === 'object' && !Array.isArray(value);
const nonempty = (value) => record(value) && Object.keys(value).length > 0;
const numeric = (value) => Number.isFinite(value) && value >= 0;
const instant = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value) && Number.isFinite(Date.parse(value));
const safeNotice = (value, domains) => {
  if (value == null) return true;
  try { const url=new URL(value); return url.protocol==='https:' && domains.includes(url.hostname); } catch { return false; }
};
export function validateRuntimeDataset(name, data) {
  if (!nonempty(data)) return false;
  switch (name) {
    case 'skillMeta':
      return data.meta?.schemaVersion === 2 && nonempty(data.byId) && nonempty(data.byName)
        && Object.entries(data.byId).every(([id, skill]) => skill?.id === id && typeof skill.name === 'string'
          && Array.isArray(skill.effects) && record(skill.condition))
        && Object.values(data.byName).every((id) => Boolean(data.byId[id]));
    case 'supportEvents':
      return Object.entries(data).every(([id, card]) => /^\d+$/.test(id) && record(card)
        && Array.isArray(card.events) && card.events.every((ev) => typeof ev.title === 'string' && Array.isArray(ev.choices))
        && record(card.energyEffectsByLB));
    case 'evolvedSkills':
      return data.meta?.server === 'global' && nonempty(data.byUmaRawId) && nonempty(data.byEvolvedName)
        && record(data.byBaseSkillName) && Object.values(data.byUmaRawId).every(Array.isArray);
    case 'teamTrialsDeckUsage':
      return data.region === 'Global' && Array.isArray(data.weeks) && data.weeks.length > 0
        && numeric(data.uniqueBuilds) && nonempty(data.groups) && Object.values(data.groups).every((g) =>
          numeric(g.builds) && Array.isArray(g.cards) && Array.isArray(g.ratios) && Array.isArray(g.decks));
    case 'teamTrialsParentUsage':
      return data.region === 'Global' && nonempty(data.groups) && record(data.inheritedNames)
        && Object.values(data.groups).every((g) => numeric(g.knownBuilds) && Array.isArray(g.parents));
    case 'communitySupportUsage':
      return data.region === 'Global' && nonempty(data.periods);
    case 'teamTrialsGlobalUsage':
      return data.region === 'Global' && nonempty(data.divisions);
    case 'championsCalendar': {
      const entries=data.editions;
      if (data.schemaVersion !== 1 || data.region !== 'Global' || !instant(data.updatedAt) ||
          !Array.isArray(entries) || entries.length < 1 || new Set(entries.map(e=>e?.number)).size !== entries.length) return false;
      return entries.every(e=> e?.region === 'global' && Number.isInteger(e.number) && e.number > 0 && e.number < 1000 &&
        typeof e.name === 'string' && e.name.trim().length > 0 && typeof e.track === 'string' && e.track.trim().length > 0 &&
        Number.isInteger(e.meters) && e.meters >= 1000 && e.meters <= 4000 && ['Turf','Dirt'].includes(e.surface) &&
        instant(e.start) && (!e.leagueSelection || instant(e.leagueSelection) && Date.parse(e.leagueSelection) <= Date.parse(e.start)) &&
        (!e.end || instant(e.end) && Date.parse(e.end) > Date.parse(e.start)) &&
        (!e.estimatedEnd || instant(e.estimatedEnd) && Date.parse(e.estimatedEnd) > Date.parse(e.start)) &&
        safeNotice(e.notice, ['umamusume.com','www.umamusume.com']) &&
        safeNotice(e.noticeMirror, ['umamusume.gg','www.umamusume.gg']) &&
        safeNotice(e.estimateSource, ['mihonostudios.com','www.mihonostudios.com']));
    }
    case 'globalTimeline': {
      const entries=data.events;
      const approx = value => instant(value) || typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));
      const datesOk = e=> {
        const start=e.start||e.estimatedStart;
        const end=e.end||e.estimatedEnd;
        return (!e.start || instant(e.start)) && (!e.end || instant(e.end)) &&
          (!e.estimatedStart || approx(e.estimatedStart)) && (!e.estimatedEnd || approx(e.estimatedEnd)) &&
          (!e.estimatedStartLatest || approx(e.estimatedStartLatest) && Date.parse(e.estimatedStartLatest)>=Date.parse(start)) &&
          (!e.estimatedLeagueSelection || approx(e.estimatedLeagueSelection)) && (!e.leagueSelection || instant(e.leagueSelection)) &&
          Boolean(start) && (!end || Date.parse(end)>=Date.parse(start));
      };
      return data.schemaVersion===1 && data.region==='Global' && instant(data.updatedAt) &&
        Array.isArray(entries) && entries.length>0 && new Set(entries.map(e=>e?.id)).size===entries.length &&
        entries.every(e=>record(e) && typeof e.id==='string' && e.id.length>0 && typeof e.name==='string' && e.name.length>0 &&
          ['banner','champions_meeting','event','campaign','other'].includes(e.category) &&
          ['confirmed','estimated'].includes(e.status) && (e.status!=='confirmed' || Boolean(e.start)) &&
          (e.status!=='estimated' || Boolean(e.estimatedStart)) && datesOk(e) &&
          typeof e.sourceLabel==='string' && typeof e.sourceUrl==='string' &&
          safeNotice(e.sourceUrl, ['umamusume.com','www.umamusume.com','umamusume.gg','www.umamusume.gg','mihonostudios.com','www.mihonostudios.com','gametora.com','www.gametora.com','uma.moe','umamoe.ru','guildmeta.com','comunidaduma.online']) &&
          (!e.imageUrl || typeof e.imageUrl==='string' && ['official','illustrative'].includes(e.imageKind) &&
            safeNotice(e.imageUrl, ['mihonostudios.com','www.mihonostudios.com','assets-webview-umamusume-en.akamaized.net']) &&
            (e.status!=='estimated' || e.imageKind==='illustrative')) &&
          (!e.freeScouts || e.category==='banner' && record(e.freeScouts) &&
            ['reported','estimated','not_listed','campaign'].includes(e.freeScouts.status) &&
            typeof e.freeScouts.sourceUrl==='string' && safeNotice(e.freeScouts.sourceUrl,['umas.gg','www.umas.gg','umamusume.com','www.umamusume.com']) &&
            typeof e.freeScouts.sourceLabel==='string' &&
            (['reported','estimated'].includes(e.freeScouts.status)
              ? Number.isInteger(e.freeScouts.count) && e.freeScouts.count>0 && e.freeScouts.count<=400
              : e.freeScouts.status==='campaign'
                ? instant(e.freeScouts.start) && instant(e.freeScouts.end) && Date.parse(e.freeScouts.end)>Date.parse(e.freeScouts.start)
                : e.freeScouts.count==null) &&
            (e.status!=='estimated' || ['estimated','not_listed'].includes(e.freeScouts.status))) &&
          (!e.cmNumber || Number.isInteger(e.cmNumber) && e.cmNumber>0));
    }
    case 'metaDecks':
      return data.schemaVersion === 1 && Array.isArray(data.entries) && data.entries.length > 0;
    default: return false;
  }
}

export function validSupplemental(data) {
  if (data?.schemaVersion !== RUNTIME_SCHEMA) return null;
  const datasets = Object.fromEntries(Object.entries(data.published?.datasets || {})
    .filter(([name, value]) => validateRuntimeDataset(name, value)));
  return {
    schemaVersion: RUNTIME_SCHEMA,
    published: data.published && {
      revision: data.published.revision,
      files: Object.fromEntries(Object.entries(data.published.files || {}).filter(([name]) => name in datasets)),
      datasets,
    },
    skillMeta: validateRuntimeDataset('skillMeta', data.skillMeta) ? data.skillMeta : null,
    checkedAt: data.checkedAt || null,
    coverage: data.coverage || null,
  };
}

export async function fetchPublishedDatasets(fetcher, previous = null, base = null) {
  if (!base && typeof document === 'undefined') return previous;
  const manifestUrl = new URL('data/runtime/manifest.json', base || document.baseURI);
  const res = await fetcher(manifestUrl.href);
  if (!res?.ok) throw Error('Manifesto de dados publicado indisponível.');
  const manifest = await res.json();
  if (manifest?.schemaVersion !== RUNTIME_SCHEMA || typeof manifest.revision !== 'string' || !record(manifest.files))
    throw Error('Manifesto de dados incompatível.');
  const datasets = { ...previous?.datasets };
  const files = { ...previous?.files };
  const failed = [];
  await Promise.all(Object.keys(RUNTIME_DATA_FILES).map(async (name) => {
    const file = manifest.files[name];
    if (!file || !/^[a-zA-Z]+-[a-f0-9]{64}\.json$/.test(file.path) || !/^[a-f0-9]{64}$/.test(file.sha256)
      || file.path !== name + '-' + file.sha256 + '.json') { failed.push(name); return; }
    if (files[name]?.sha256 === file.sha256 && validateRuntimeDataset(name, datasets[name])) return;
    try {
      const url = new URL(file.path, manifestUrl);
      const response = await fetcher(url.href);
      if (!response?.ok) throw Error('HTTP');
      const raw = await response.text();
      if (globalThis.crypto?.subtle) {
        const hash = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
        const actual = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
        if (actual !== file.sha256) throw Error('Hash divergente');
      }
      const data = JSON.parse(raw);
      if (!validateRuntimeDataset(name, data)) throw Error('Dados incompatíveis');
      datasets[name] = data;
      files[name] = file;
    } catch { failed.push(name); }
  }));
  return { revision: manifest.revision, datasets, files, failed };
}
