import { useState, useEffect, useCallback } from 'react';
import { GameRepository } from '../engine/GameRepository';
import { RecommendationEngine } from '../engine/RecommendationEngine';

const makeSnapshot = (repo) => ({ repo, engine: new RecommendationEngine(repo), dbMeta: { ...repo.getMeta() } });
let sharedSnapshot = makeSnapshot(new GameRepository());
let sharedSyncStatus = { state: 'idle', mode: null, checkedAt: null };
const listeners = new Set();
let syncJob = null;
let syncJobMode = null;
let lastAutoAttempt = 0;
const emit = () => listeners.forEach(listener => listener());

function publishRepository(repo) {
  sharedSnapshot = makeSnapshot(repo.forkSnapshot());
  emit();
  return sharedSnapshot;
}

function publishVerification(repo) {
  // No content changed: keep the current repo/engine, including any custom
  // import made while the fetch ran. Expose new metadata to InfoTab only.
  sharedSnapshot.repo.adoptSyncVerification(repo);
  sharedSnapshot = { ...sharedSnapshot, dbMeta: { ...repo.getMeta() } };
  emit();
}

function syncStatus(next) {
  sharedSyncStatus = next;
  emit();
}

function runRepositorySync(mode, { retry = false } = {}) {
  if (syncJob) return syncJob;
  const now = Date.now();
  if (globalThis.navigator?.onLine === false) {
    const error = 'Sem conexão; dados locais preservados.';
    syncStatus({ state: 'offline', mode, checkedAt: new Date(now).toISOString(), error });
    return Promise.resolve({ success: false, reason: 'offline', error });
  }
  // StrictMode remounts and noisy online events should not repeat a check.
  // A page reload resets this guard and always verifies the small manifest.
  if (mode === 'auto' && !retry && now - lastAutoAttempt < 3000) return Promise.resolve({ success: false, reason: 'cooldown' });
  lastAutoAttempt = now;
  syncJobMode = mode;
  syncStatus({ state: 'checking', mode, checkedAt: null });
  const repoAtStart = sharedSnapshot.repo.forkSnapshot();
  const execute = async () => {
    const adopted = await repoAtStart.adoptNewerStoredSync();
    const result = await repoAtStart.fetchRemoteUpdates({ mode, retry });
    if (adopted) repoAtStart.loadData();
    return { ...result, cacheChanged: adopted };
  };
  // Web Locks also serialize independent browser tabs when supported. A tab
  // waiting its turn re-reads the cache before requesting large data.
  const locked = () => globalThis.navigator?.locks?.request
    ? globalThis.navigator.locks.request('carotlabs-catalog-sync', execute) : execute();
  syncJob = Promise.resolve().then(locked)
    .catch(error => ({ success: false, error: error?.message || 'Falha na verificação.' }))
    .then(result => {
      if (result.cacheChanged || (result.success && result.changed !== false)) {
        // fetchRemoteUpdates reads persisted custom items when applying new
        // catalogue data; a simultaneous custom import is not overwritten.
        publishRepository(repoAtStart);
      } else if (result.success) publishVerification(repoAtStart);
      syncStatus({
        state: result.success ? result.partial ? 'partial' : 'current' : 'offline',
        mode, checkedAt: result.coverage?.checkedAt || new Date().toISOString(),
        ...(result.error ? { error: result.error } : {}),
      });
      return result;
    })
    .finally(() => { syncJob = null; syncJobMode = null; });
  return syncJob;
}

export function useRepository({ onStatus } = {}) {
  const [isRepoReady, setIsRepoReady] = useState(false);
  const [snapshot, setSnapshot] = useState(() => sharedSnapshot);
  const [status, setStatus] = useState(() => sharedSyncStatus);

  useEffect(() => {
    const update = () => {
      setSnapshot(sharedSnapshot);
      setStatus(sharedSyncStatus);
    };
    listeners.add(update);
    update();
    return () => { listeners.delete(update); };
  }, []);

  useEffect(() => {
    let active = true;
    const initialRepo = sharedSnapshot.repo;
    initialRepo.init()
      .then(() => {
        if (!active) return;
        if (sharedSnapshot.repo === initialRepo) publishRepository(initialRepo);
        setIsRepoReady(true);
      })
      .catch(() => {
        if (!active) return;
        setIsRepoReady(true);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isRepoReady) return;
    // Render cached data first; the network never gates the initial UI.
    const timer = setTimeout(() => { void runRepositorySync('auto'); }, 150);
    const onOnline = () => { void runRepositorySync('auto', { retry: true }); };
    const onOffline = () => {
      if (!syncJob) syncStatus({ state: 'offline', mode: 'auto', checkedAt: new Date().toISOString(), error: 'Sem conexão; dados locais preservados.' });
    };
    globalThis.window?.addEventListener('online', onOnline);
    globalThis.window?.addEventListener('offline', onOffline);
    return () => {
      clearTimeout(timer);
      globalThis.window?.removeEventListener('online', onOnline);
      globalThis.window?.removeEventListener('offline', onOffline);
    };
  }, [isRepoReady]);

  // Custom inventory imports may complete while a sync is running. Rebuild
  // from the newest shared snapshot, never a React callback's older fork.
  const refreshMeta = useCallback(() => {
    const latest = sharedSnapshot.repo.forkSnapshot();
    latest.loadData();
    return publishRepository(latest);
  }, []);

  const handleSyncRemote = useCallback(async () => {
    if (onStatus) onStatus(null);
    const joiningAuto = syncJobMode === 'auto';
    let result = await runRepositorySync('manual');
    // When a manual action coincides with a lightweight auto check, finish a
    // forced check afterwards; never launch two simultaneous fetches.
    if (joiningAuto && result.success &&
      [result.coverage?.umas, result.coverage?.cards, result.coverage?.skills].includes('cached')) {
      result = await runRepositorySync('manual');
    }
    if (onStatus) {
      if (result.success) {
        onStatus({
          type: 'success',
          text: (result.partial ? 'Sincronização parcial ' : 'Banco sincronizado ') + '(v' + result.appVersion + '): ' +
            sharedSnapshot.repo.getAllUmas().length + ' Umas e ' + sharedSnapshot.repo.getAllSupportCards().length +
            ' cartas na base. Todas as abas atualizadas com dados válidos.' +
            (result.partial ? ' Fontes indisponíveis mantiveram os dados anteriores.' : ''),
        });
      } else {
        onStatus({
          type: 'error',
          text: 'Não foi possível conectar às fontes remotas agora. Mantendo a base de dados local.',
        });
      }
    }
    return result;
  }, [onStatus]);

  return {
    ...snapshot,
    isRepoReady,
    isSyncing: status.state === 'checking',
    syncStatus: status,
    refreshMeta,
    handleSyncRemote,
  };
}
