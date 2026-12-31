import {
  SYNCED_KEYS,
  runMigrations,
  syncedStore as defaultSyncedStore,
} from '../storage/index.js';
import { getCharacterImageUrl, getSupportCardImageUrl } from './assetUrls.js';
import { setEvolvedSkillsData, setSkillMetaData } from './skills/classify.js';
import {
  buildCharacterSkillsLookup,
  buildSupportTitleLookup,
  mapUmaToolsDataset,
} from './UmaToolsMapper.js';
import { validateMaster } from './validateMaster.js';
import { fetchPublishedDatasets, validSupplemental, validateRuntimeDataset, RUNTIME_SCHEMA, RUNTIME_DATA_FILES } from './runtimeData.js';

let heavyDataCachePromise = null;
let cachedGameMasterData = null;

function loadHeavyGameData() {
  if (!heavyDataCachePromise) {
    heavyDataCachePromise = Promise.all([
      import('../data/game_master.json'),
      import('../data/skill_meta.json'),
      import('../data/support_events_data.json'),
      import('../data/evolved_skills_data.json'),
    ]).then(([masterMod, skillMetaMod, eventsMod, evolvedMod]) => {
      const resolvedMaster = masterMod.default || masterMod || {};
      cachedGameMasterData = resolvedMaster;
      return {
        gameMasterData: resolvedMaster,
        skillMetaData: skillMetaMod.default || skillMetaMod || {},
        supportEventsData: eventsMod.default || eventsMod || {},
        evolvedSkillsData: evolvedMod.default || evolvedMod || {},
      };
    });
  }
  return heavyDataCachePromise;
}

const UMA_MOE_VER_URL = 'https://uma.moe/api/ver';
const UMATOOLS_UMAS_URL =
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/uma_data.json';
const UMATOOLS_CARDS_URL =
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/support_hints.json';
const UMATOOLS_TITLES_URL =
  'https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/data/supportCards.json';
const UMATOOLS_CHARS_URL =
  'https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/data/characters.json';
const UMATOOLS_SKILLS_URL = 'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/skills_all.json';
const REMOTE_FETCH_TIMEOUT_MS = 10000;
// The same-origin manifest is small and checked on every visit. The larger
// public source payloads are checked at most once per hour after a success.
export const AUTO_HEAVY_SYNC_TTL_MS = 60 * 60 * 1000;
const AUTO_FAILURE_RETRY_MS = 5 * 60 * 1000;
const fresh = (stamp, now, ttl = AUTO_HEAVY_SYNC_TTL_MS) => {
  const age = now - Date.parse(stamp || '');
  return Number.isFinite(age) && age >= 0 && age < ttl;
};

function mergeCatalogRows(previous, incoming, merge = (_, row) => row) {
  const rows = new Map((previous || []).map(row => [row.id, row]));
  for (const row of incoming || []) rows.set(row.id, merge(rows.get(row.id), row));
  return [...rows.values()];
}
const nonEmptyObject = value => value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length > 0;
const keepUmaMetadata = (old, row) => ({
  ...row,
  baseStatsByStar: nonEmptyObject(row.baseStatsByStar) ? row.baseStatsByStar : old?.baseStatsByStar || {},
  innateSkills: row.innateSkills?.length ? row.innateSkills : old?.innateSkills || [],
  awakeningSkills: row.awakeningSkills?.length ? row.awakeningSkills : old?.awakeningSkills || [],
  uniqueSkillName: row.uniqueSkillName || old?.uniqueSkillName || '',
});
const keepCardMetadata = (old, row) => ({ ...row, title: row.title || old?.title || '' });


async function fetchWithTimeout(url, timeoutMs = REMOTE_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

function mergeSkillMetadata(...sources) {
  const valid = sources.filter((data) => validateRuntimeDataset('skillMeta', data));
  if (!valid.length) return null;
  valid.sort((a, b) => (Date.parse(a.meta?.generatedAt) || 0) - (Date.parse(b.meta?.generatedAt) || 0));
  const byId = Object.assign({}, ...valid.map((data) => data.byId));
  const byName = Object.assign({}, ...valid.map((data) => data.byName));
  return { meta: { ...valid.at(-1).meta, skillCount: Object.keys(byId).length, nameIndexCount: Object.keys(byName).length }, byId, byName };
}

function generateCustomId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}${crypto.randomUUID()}`;
  }
  return `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function safeParseStorage(storage, key, fallback) {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteStorage(storage, key, value) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignora falha de cota
  }
}

function enrichUmaWithEvolvedSkills(uma, evolvedSkillsData) {
  if (!uma) return uma;
  const rawKey = String(uma.rawId || String(uma.id || '').replace(/^uma_/, ''));
  const evos = evolvedSkillsData?.byUmaRawId?.[rawKey] || [];
  if (!evos.length) {
    return {
      ...uma,
      evolvedSkills: uma.evolvedSkills || [],
    };
  }

  const enrichedAwakening = (uma.awakeningSkills || []).map((sk) => {
    const matchedEvos = evos.filter(
      (ev) =>
        ev.potentialLevel === sk.potentialLevel ||
        (ev.baseSkillName && ev.baseSkillName === sk.skillName)
    );
    return {
      ...sk,
      evolvedSkills: matchedEvos,
      primaryEvolution: matchedEvos[0] || null,
    };
  });

  return {
    ...uma,
    awakeningSkills: enrichedAwakening,
    evolvedSkills: evos,
  };
}

function fillMissingInitialStats(card, bundled) {
  if (!bundled?.effectsByLB) return card;
  const effectsByLB = { ...card.effectsByLB };
  for (const [lb, bundledEffects] of Object.entries(bundled.effectsByLB)) {
    if (!bundledEffects.initialStats || effectsByLB[lb]?.initialStats != null) continue;
    effectsByLB[lb] = {
      ...(effectsByLB[lb] || bundledEffects),
      initialStats: bundledEffects.initialStats,
    };
  }
  return {
    ...card,
    effectsByLB,
    fixedUnique: card.fixedUnique ?? bundled.fixedUnique,
    comparisonSupport: card.comparisonSupport ?? (
      card.effectsByLB?.[4]?.initialStats == null ? bundled.comparisonSupport : undefined
    ),
  };
}

function enrichSupportCardWithEvents(card, supportEventsData) {
  if (!card) return card;
  const rawKey = String(card.rawId || String(card.id || '').replace(/^card_/, ''));
  const evData = supportEventsData?.[rawKey];
  if (!evData) {
    return {
      ...card,
      events: card.events || [],
      energySummary: card.energySummary || null,
      goldSkillInfo: card.goldSkillInfo || null,
    };
  }

  const mergedEffectsByLB = { ...(card.effectsByLB || {}) };
  for (let lb = 0; lb <= 4; lb += 1) {
    const lbKey = String(lb);
    const existing = mergedEffectsByLB[lbKey] || {};
    const extra = evData.energyEffectsByLB?.[lbKey] || {};
    mergedEffectsByLB[lbKey] = {
      ...existing,
      eventRecovery: existing.eventRecovery || extra.eventRecovery || 0,
      eventEffectiveness: existing.eventEffectiveness || extra.eventEffectiveness || 0,
      failureProtection: existing.failureProtection || extra.failureProtection || 0,
      energyCostReduction: existing.energyCostReduction || extra.energyCostReduction || 0,
      witFriendshipRecovery: existing.witFriendshipRecovery || extra.witFriendshipRecovery || 0,
      skillPointBonus: existing.skillPointBonus || extra.skillPointBonus || 0,
    };
  }

  return {
    ...card,
    effectsByLB: mergedEffectsByLB,
    events: card.events?.length ? card.events : evData.events || [],
    energySummary: card.energySummary || evData.energySummary || null,
    goldSkillInfo: card.goldSkillInfo || evData.goldSkillInfo || null,
  };
}

export class GameRepository {
  constructor({
    syncedStore = defaultSyncedStore,
    localStorage: storage = typeof globalThis !== 'undefined' ? globalThis.localStorage : null,
  } = {}) {
    this.syncedStore = syncedStore;
    this.localStorage = storage;
    this.scenarios = new Map();
    this.umas = new Map();
    this.supportCards = new Map();
    this.initialized = false;
    this._initPromise = null;
    this._gameMasterData = cachedGameMasterData || { scenarios: [], umas: [], supportCards: [] };
    this._heavyData = null;
    this._supportEventsData = {};
    this._evolvedSkillsData = {};
    this._syncedCache = {
      synced_umas: [],
      synced_cards: [],
      synced_meta: null,
      synced_supplemental: null,
    };
    this.meta = this._gameMasterData.meta || {
      source: 'uma.moe + daftuyda/UmaTools',
      server: 'global',
      appVersion: '1.36.0',
      resourceVersion: '',
      updatedAt: '',
    };
    // Se a base já estiver em cache em memória, carrega de imediato; caso contrário, init() faz o lazy-load
    if (cachedGameMasterData) {
      this.loadData({
        synced_umas: safeParseStorage(this.localStorage, 'synced_umas', []),
        synced_cards: safeParseStorage(this.localStorage, 'synced_cards', []),
        synced_meta: safeParseStorage(this.localStorage, 'synced_meta', null),
      });
    }
  }

  async init() {
    if (this.initialized) return this;
    if (this._initPromise) return this._initPromise;

    this._initPromise = (async () => {
      const heavyDataPromise = loadHeavyGameData();
      await runMigrations({
        syncedStore: this.syncedStore,
        localStorage: this.localStorage,
      });

      const [stored, heavyData] = await Promise.all([
        this.syncedStore.getMany(SYNCED_KEYS),
        heavyDataPromise,
      ]);

      this._gameMasterData = heavyData.gameMasterData;
      this._heavyData = heavyData;

      const syncedPayload = {
        synced_umas: Array.isArray(stored.synced_umas) ? stored.synced_umas : [],
        synced_cards: Array.isArray(stored.synced_cards) ? stored.synced_cards : [],
        synced_meta:
          stored.synced_meta && typeof stored.synced_meta === 'object' ? stored.synced_meta : null,
        synced_supplemental: validSupplemental(stored.synced_supplemental),
      };

      this._syncedCache = syncedPayload;
      this.loadData(syncedPayload);
      this.initialized = true;
      return this;
    })();

    return this._initPromise;
  }

  getDataSnapshot(name, fallback = null) {
    const supplemental = this._syncedCache?.synced_supplemental;
    if (name === 'skillMeta' && supplemental?.skillMeta) return supplemental.skillMeta;
    return supplemental?.published?.datasets?.[name] ?? fallback;
  }

  loadData(syncedOverride = null) {
    this.scenarios.clear();
    this.umas.clear();
    this.supportCards.clear();

    const masterData = this._gameMasterData || {};
    this.meta = masterData.meta || {
      source: 'uma.moe + daftuyda/UmaTools',
      server: 'global',
      appVersion: '1.36.0',
      resourceVersion: '',
      updatedAt: '',
    };

    const supplemental = syncedOverride?.synced_supplemental ?? this._syncedCache?.synced_supplemental;
    if (this._heavyData) {
      const datasets = supplemental?.published?.datasets || {};
      this._supportEventsData = datasets.supportEvents || this._heavyData.supportEventsData;
      this._evolvedSkillsData = datasets.evolvedSkills || this._heavyData.evolvedSkillsData;
      const selectedSkill = supplemental?.skillMeta || datasets.skillMeta || this._heavyData.skillMetaData;
      setSkillMetaData(selectedSkill);
      setEvolvedSkillsData(this._evolvedSkillsData);
    }
    const evolvedData = this._evolvedSkillsData;
    const eventsData = this._supportEventsData;

    (masterData.scenarios || []).forEach((s) => this.scenarios.set(s.id, s));
    (masterData.umas || []).forEach((u) =>
      this.umas.set(u.id, enrichUmaWithEvolvedSkills(u, evolvedData))
    );
    (masterData.supportCards || []).forEach((c) =>
      this.supportCards.set(c.id, enrichSupportCardWithEvents(c, eventsData))
    );

    const syncedData = syncedOverride || this._syncedCache;
    if (syncedData?.synced_meta) {
      this.meta = syncedData.synced_meta;
    }

    const remoteUmas = Array.isArray(syncedData?.synced_umas) ? syncedData.synced_umas : [];
    const remoteCards = Array.isArray(syncedData?.synced_cards) ? syncedData.synced_cards : [];
    const customUmas = safeParseStorage(this.localStorage, 'custom_umas', []);
    const customCards = safeParseStorage(this.localStorage, 'custom_cards', []);

    [...remoteUmas, ...customUmas].forEach((u) => {
      const bundled = this.umas.get(u.id);
      const needsImageUpgrade = u.rawId && !u.thumb && u.image;
      const upgradedImage = needsImageUpgrade ? getCharacterImageUrl(u.rawId) : u.image;
      const upgradedThumb = needsImageUpgrade ? u.image : u.thumb || bundled?.thumb || '';

      if (!u.baseStatsByStar || !u.awakeningSkills?.length || needsImageUpgrade) {
        this.umas.set(
          u.id,
          enrichUmaWithEvolvedSkills(
            {
              ...u,
              image: upgradedImage || bundled?.image || '',
              thumb: upgradedThumb,
              baseStatsByStar: u.baseStatsByStar || bundled?.baseStatsByStar || {},
              awakeningSkills:
                u.awakeningSkills?.length > 0 ? u.awakeningSkills : bundled?.awakeningSkills || [],
              innateSkills: u.innateSkills?.length > 0 ? u.innateSkills : bundled?.innateSkills || [],
              uniqueSkillName: u.uniqueSkillName || bundled?.uniqueSkillName || '',
            },
            evolvedData
          )
        );
      } else {
        this.umas.set(u.id, enrichUmaWithEvolvedSkills(u, evolvedData));
      }
    });

    const enrichedRemoteCards = remoteCards.map((c) =>
      fillMissingInitialStats(c, this.supportCards.get(c.id))
    );
    [...enrichedRemoteCards, ...customCards].forEach((c) => {
      if (c.rawId && !c.thumb && c.image) {
        this.supportCards.set(
          c.id,
          enrichSupportCardWithEvents(
            {
              ...c,
              thumb: c.image,
              image: getSupportCardImageUrl(c.rawId),
            },
            eventsData
          )
        );
      } else {
        this.supportCards.set(c.id, enrichSupportCardWithEvents(c, eventsData));
      }
    });
  }

  async fetchRemoteUpdates({ timeoutMs = REMOTE_FETCH_TIMEOUT_MS, mode = 'manual', retry = false, now = Date.now() } = {}) {
    const stamp = new Date(now).toISOString();
    const cache = this._syncedCache || {};
    const previous = validSupplemental(cache.synced_supplemental);
    const priorCoverage = this.meta?.syncCoverage || previous?.coverage || {};
    const verifiedAt = { ...priorCoverage.verifiedAt };
    const attemptedAt = { ...priorCoverage.attemptedAt };
    const priorCheckedAt = priorCoverage.checkedAt;
    // Manual checks always fetch all sources. Auto skips only recently verified
    // heavy sources; retained data after an error is not mistaken for fresh data.
    const due = name => mode !== 'auto' || retry || (!fresh(verifiedAt[name], now) &&
      !fresh(attemptedAt[name], now, AUTO_FAILURE_RETRY_MS));
    const catalogDue = due('umas') || due('cards');
    const request = async (name, url, shouldFetch = due(name)) => {
      if (!shouldFetch) return { skipped: true };
      attemptedAt[name] = stamp;
      try {
        const response = await fetchWithTimeout(url, timeoutMs);
        if (!response?.ok) return { reason: 'http_error', error: 'HTTP ' + (response?.status ?? 'indisponível') };
        return { raw: await response.json() };
      } catch (error) {
        return { reason: error?.name === 'AbortError' ? 'timeout' : 'network_error', error: error?.message };
      }
    };
    const status = (name, result, valid) => {
      if (valid) { verifiedAt[name] = stamp; return 'online'; }
      return result.skipped && fresh(verifiedAt[name], now) ? 'cached' : 'retained';
    };
    try {
      const [ver, umasResult, cardsResult, titlesResult, charsResult, skillsResult, manifest] = await Promise.all([
        request('version', UMA_MOE_VER_URL, catalogDue),
        request('umas', UMATOOLS_UMAS_URL),
        request('cards', UMATOOLS_CARDS_URL),
        request('titles', UMATOOLS_TITLES_URL),
        request('characters', UMATOOLS_CHARS_URL),
        request('skills', UMATOOLS_SKILLS_URL),
        fetchPublishedDatasets(url => fetchWithTimeout(url, timeoutMs), previous?.published)
          .then(value => ({ value }))
          .catch(error => ({ error })),
      ]);

      let titleLookup = {}, charSkillsLookup = {};
      try { if (Array.isArray(titlesResult.raw)) titleLookup = buildSupportTitleLookup(titlesResult.raw); } catch { /* retained */ }
      try { if (Array.isArray(charsResult.raw)) charSkillsLookup = buildCharacterSkillsLookup(charsResult.raw); } catch { /* retained */ }
      const titlesValid = nonEmptyObject(titleLookup);
      const charsValid = nonEmptyObject(charSkillsLookup);
      let mappedUmas, mappedCards;
      const scenarios = this.getAllScenarios();
      // Validate the two catalog collections independently; a broken endpoint
      // must not prevent the other endpoint (or runtime manifest) from updating.
      try {
        if (Array.isArray(umasResult.raw)) {
          const mapped = mapUmaToolsDataset(umasResult.raw, [], { serverFilter: 'global', charSkillsLookup });
          if (validateMaster({ scenarios, umas: mapped.umas, supportCards: this._gameMasterData.supportCards }).valid)
            mappedUmas = mapped.umas;
          else umasResult.reason = 'invalid_data';
        } else if (umasResult.raw != null) umasResult.reason = 'invalid_data';
      } catch { umasResult.reason = 'invalid_data'; }
      try {
        if (Array.isArray(cardsResult.raw)) {
          const mapped = mapUmaToolsDataset([], cardsResult.raw, { serverFilter: 'global', titleLookup });
          if (validateMaster({ scenarios, umas: this._gameMasterData.umas, supportCards: mapped.supportCards }).valid)
            mappedCards = mapped.supportCards;
          else cardsResult.reason = 'invalid_data';
        } else if (cardsResult.raw != null) cardsResult.reason = 'invalid_data';
      } catch { cardsResult.reason = 'invalid_data'; }
      const umasStatus = status('umas', umasResult, Boolean(mappedUmas));
      const cardsStatus = status('cards', cardsResult, Boolean(mappedCards));
      const titlesStatus = status('titles', titlesResult, titlesValid);
      const charactersStatus = status('characters', charsResult, charsValid);

      // Do not delete cards/Umas just because a remote snapshot is incomplete.
      // User inventory and custom items refer to IDs and are never written here.
      let nextUmas = mappedUmas
        ? mergeCatalogRows(cache.synced_umas, mappedUmas, (old,row) => keepUmaMetadata(old || this.umas.get(row.id), row))
        : cache.synced_umas || [];
      let nextCards = mappedCards
        ? mergeCatalogRows(cache.synced_cards, mappedCards, (old,row) => keepCardMetadata(old || this.supportCards.get(row.id), row))
        : cache.synced_cards || [];
      // Apply valid optional lookups even if the primary collection was cached
      // or temporarily failed. Missing lookup entries never erase prior names/skills.
      if (charsValid) nextUmas = nextUmas.map(row => keepUmaMetadata(row, {
        ...row, ...(charSkillsLookup[row.rawId || String(row.id).replace(/^uma_/,'')] || {}),
      }));
      if (titlesValid) nextCards = nextCards.map(row => ({
        ...row, title: titleLookup[row.rawId || String(row.id).replace(/^card_/,'')] || row.title || '',
      }));
      const catalogStatus = [umasStatus,cardsStatus].every(value => value === 'online') ? 'online'
        : [umasStatus,cardsStatus].every(value => value === 'cached') ? 'cached'
          : [umasStatus,cardsStatus].some(value => value === 'online' || value === 'cached') ? 'partial' : 'retained';

      const publishedResult = manifest.value;
      const manifestConfirmed = Boolean(publishedResult && Array.isArray(publishedResult.failed));
      const published = manifestConfirmed ? publishedResult : previous?.published || null;
      const publishedStatus = manifestConfirmed ? (publishedResult.failed.length ? 'partial' : 'published') : 'retained';
      const publishedValid = manifestConfirmed && publishedResult.failed.length < Object.keys(RUNTIME_DATA_FILES).length;
      if (publishedValid) verifiedAt.published = stamp;
      attemptedAt.published = stamp;

      const baselineSkills = mergeSkillMetadata(this._heavyData?.skillMetaData, published?.datasets?.skillMeta, previous?.skillMeta);
      let skillMeta = previous?.skillMeta ? baselineSkills : null;
      let validLiveSkills = false;
      if (skillsResult.raw) {
        try {
          const { buildSkillMetadata } = await import('./buildSkillMetadata.js');
          const mappedSkills = buildSkillMetadata(skillsResult.raw, UMATOOLS_SKILLS_URL);
          const minimum = Math.max(1, Math.floor(Object.keys(baselineSkills?.byId || {}).length * 0.8));
          if (validateRuntimeDataset('skillMeta', mappedSkills) && Object.keys(mappedSkills.byId).length >= minimum) {
            skillMeta = mergeSkillMetadata(baselineSkills, mappedSkills);
            validLiveSkills = true;
          }
        } catch { /* conserva a última base válida */ }
      }
      const liveSkillStatus = status('skills', skillsResult, validLiveSkills);
      const coreSuccess = Boolean(mappedUmas || mappedCards);
      const anySuccess = coreSuccess || titlesValid || charsValid || validLiveSkills || publishedValid;
      if (!anySuccess) {
        const failed = [umasResult, cardsResult, titlesResult, charsResult, skillsResult].filter(value => !value.skipped);
        const reason = failed.some(value => value.reason === 'timeout') ? 'timeout'
          : failed.some(value => value.reason === 'invalid_data') ? 'invalid_data'
            : failed.some(value => value.reason === 'http_error') ? 'http_error' : 'network_error';
        const error = reason === 'timeout' ? 'Tempo limite ao sincronizar.'
          : reason === 'invalid_data' ? 'Dados remotos incompatíveis.'
            : reason === 'http_error' ? 'Falha HTTP ao consultar as fontes remotas.' : 'Não foi possível consultar as fontes remotas.';
        return { success: false, reason, error };
      }

      const failedSources = Object.entries({
        umas: umasStatus, cards: cardsStatus, titles: titlesStatus, characters: charactersStatus,
        skills: liveSkillStatus, published: publishedStatus,
      }).filter(([, value]) => value === 'retained' || value === 'partial').map(([name]) => name);
      const coverage = {
        catalog: catalogStatus, umas: umasStatus, cards: cardsStatus, titles: titlesStatus, characters: charactersStatus,
        skills: liveSkillStatus, published: publishedStatus, verifiedAt, attemptedAt, failedSources,
        publishedRevision: published?.revision || null,
        failedDatasets: publishedResult?.failed || [],
        checkedAt: stamp,
        skillCount: Object.keys((skillMeta || published?.datasets?.skillMeta || this._heavyData?.skillMetaData)?.byId || {}).length,
      };
      // A successful lightweight check may only update the verification dates,
      // without changing any catalogue identity or restarting the worker.
      const publishedChanged = manifestConfirmed &&
        JSON.stringify(publishedResult.files) !== JSON.stringify(previous?.published?.files);
      const collectionChanged = (mappedUmas || charsValid) && JSON.stringify(nextUmas) !== JSON.stringify(cache.synced_umas || []) ||
        (mappedCards || titlesValid) && JSON.stringify(nextCards) !== JSON.stringify(cache.synced_cards || []);
      const oldSkill = previous?.skillMeta || this._heavyData?.skillMetaData;
      const skillChanged = validLiveSkills && (
        JSON.stringify(skillMeta?.byId) !== JSON.stringify(oldSkill?.byId) ||
        JSON.stringify(skillMeta?.byName) !== JSON.stringify(oldSkill?.byName)
      );
      const changed = Boolean(collectionChanged || skillChanged || publishedChanged);
      const supplemental = { schemaVersion: RUNTIME_SCHEMA, published, skillMeta, checkedAt: stamp, coverage };
      const verData = ver.raw || {};
      const versionConfirmed = umasStatus === 'online' && cardsStatus === 'online';
      const nextMeta = {
        ...this.meta,
        source: 'uma.moe + daftuyda/UmaTools + umamusumedb',
        server: 'global',
        appVersion: versionConfirmed ? verData.app_version || this.meta.appVersion : this.meta.appVersion,
        resourceVersion: versionConfirmed ? verData.resource_version || this.meta.resourceVersion : this.meta.resourceVersion,
        updatedAt: versionConfirmed ? verData.updated_at || this.meta.updatedAt : this.meta.updatedAt,
        syncedAt: (changed || !this.meta.syncedAt) ? stamp : this.meta.syncedAt,
        syncCoverage: coverage,
      };
      const syncedPayload = {
        synced_umas: nextUmas, synced_cards: nextCards, synced_meta: nextMeta, synced_supplemental: supplemental,
      };
      const contentWrite = changed || !priorCheckedAt;
      // When all hashes/content match, write only the tiny verification record
      // instead of serializing the complete catalogue again.
      await this.syncedStore.setMany(contentWrite ? syncedPayload : { synced_meta: nextMeta });
      this._syncedCache = contentWrite ? syncedPayload : { ...cache, synced_meta: nextMeta };
      if (contentWrite) this.loadData(syncedPayload);
      else this.meta = nextMeta;

      return {
        success: true, changed: changed || !priorCheckedAt,
        partial: failedSources.length > 0 || coverage.failedDatasets.length > 0,
        countUmas: nextUmas.length, countCards: nextCards.length,
        appVersion: nextMeta.appVersion, resourceVersion: nextMeta.resourceVersion, coverage,
      };
    } catch (err) {
      const isTimeout = err?.name === 'AbortError';
      const reason = isTimeout ? 'timeout' : 'network_error';
      const error = isTimeout ? 'Tempo limite ao sincronizar.' : err?.message || 'Erro de rede ao sincronizar.';
      console.warn('Falha na sincronização. Mantendo dados locais:', error);
      return { success: false, reason, error };
    }
  }

  getCustomUmas() {
    return safeParseStorage(this.localStorage, 'custom_umas', []);
  }

  getCustomCards() {
    return safeParseStorage(this.localStorage, 'custom_cards', []);
  }

  importCustomItems({ customUmas = [], customCards = [], mode = 'merge' } = {}) {
    let nextUmas;
    let nextCards;

    if (mode === 'replace') {
      nextUmas = [...customUmas];
      nextCards = [...customCards];
    } else {
      const umaMap = new Map(this.getCustomUmas().map((u) => [u.id, u]));
      customUmas.forEach((u) => umaMap.set(u.id, u));
      nextUmas = Array.from(umaMap.values());

      const cardMap = new Map(this.getCustomCards().map((c) => [c.id, c]));
      customCards.forEach((c) => cardMap.set(c.id, c));
      nextCards = Array.from(cardMap.values());
    }

    safeWriteStorage(this.localStorage, 'custom_umas', nextUmas);
    safeWriteStorage(this.localStorage, 'custom_cards', nextCards);
    this.loadData();
  }

  addNewMasterUma(umaData) {
    const id = generateCustomId('uma_custom_');
    const newUma = { id, ...umaData };
    this.umas.set(id, newUma);

    const customUmas = this.getCustomUmas();
    customUmas.push(newUma);
    safeWriteStorage(this.localStorage, 'custom_umas', customUmas);
    return newUma;
  }

  addNewMasterCard(cardData) {
    const id = generateCustomId('card_custom_');
    const newCard = { id, ...cardData };
    this.supportCards.set(id, newCard);

    const customCards = this.getCustomCards();
    customCards.push(newCard);
    safeWriteStorage(this.localStorage, 'custom_cards', customCards);
    return newCard;
  }

  // Publish a new identity for React subscribers after a successful catalog
  // change. Maps are copied; an older view keeps its previous catalog.
  forkSnapshot() {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this, {
      scenarios: new Map(this.scenarios),
      umas: new Map(this.umas),
      supportCards: new Map(this.supportCards),
      meta: { ...this.meta },
      _initPromise: null,
    });
  }

  async adoptNewerStoredSync() {
    // Same-origin tabs share IndexedDB. Read the winning snapshot under the
    // browser's sync lock before deciding which sources have become stale.
    try {
      const stored = await this.syncedStore.getMany(SYNCED_KEYS);
      const incoming = stored.synced_meta;
      const incomingStamp = Date.parse(incoming?.syncCoverage?.checkedAt || incoming?.syncedAt || '');
      const ownStamp = Date.parse(this.meta?.syncCoverage?.checkedAt || this.meta?.syncedAt || '') || 0;
      if (!Number.isFinite(incomingStamp) || incomingStamp <= ownStamp) return false;
      this._syncedCache = {
        synced_umas: Array.isArray(stored.synced_umas) ? stored.synced_umas : [],
        synced_cards: Array.isArray(stored.synced_cards) ? stored.synced_cards : [],
        synced_meta: incoming,
        synced_supplemental: validSupplemental(stored.synced_supplemental),
      };
      this.meta = incoming;
      return true;
    } catch { return false; }
  }

  // When only verification dates changed, preserve maps and recommendation
  // memoization. Called only with a result whose content did not change.
  adoptSyncVerification(checkedRepo) {
    this.meta = { ...checkedRepo.meta };
    this._syncedCache = checkedRepo._syncedCache;
  }

  getMeta() {
    return this.meta;
  }

  getUma(id) {
    return this.umas.get(id);
  }

  getSupportCard(id) {
    return this.supportCards.get(id);
  }

  getScenario(id) {
    return this.scenarios.get(id);
  }

  getAllScenarios() {
    return Array.from(this.scenarios.values());
  }

  getAllSupportCards() {
    return Array.from(this.supportCards.values());
  }

  getAllUmas() {
    return Array.from(this.umas.values());
  }
}