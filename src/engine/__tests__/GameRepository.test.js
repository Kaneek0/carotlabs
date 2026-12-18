import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameRepository } from '../GameRepository';
import gameMaster from '../../data/game_master.json';

describe('GameRepository (caracterização)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('carrega as Umas, cartas de suporte e cenários embutidos', async () => {
    const repo = new GameRepository();
    await repo.init();

    expect(repo.getAllScenarios().length).toBeGreaterThanOrEqual(5);
    expect(repo.getAllUmas().length).toBeGreaterThan(100);
    expect(repo.getAllSupportCards().length).toBeGreaterThan(200);

    expect(repo.getScenario('scenario_grandmasters')).toBeDefined();
    expect(repo.getUma('uma_100101')?.name).toBe('Special Week');
    expect(repo.getSupportCard('card_30002')?.name).toBe('Silence Suzuka (SSR)');

    expect({
      scenarios: repo.getAllScenarios().map((s) => s.id),
      umaCount: repo.getAllUmas().length,
      cardCount: repo.getAllSupportCards().length,
    }).toMatchSnapshot();
  });

  it('preserva os atributos iniciais do catálogo em cartas sincronizadas antes da atualização', async () => {
    const original = gameMaster.supportCards.find((c) => c.id === 'card_30078');
    const effectsByLB = Object.fromEntries(
      Object.entries(original.effectsByLB).map(([lb, values]) => {
        const legacy = { ...values };
        delete legacy.initialStats;
        return [lb, legacy];
      })
    );
    effectsByLB[4].trainingBonus = 12;
    const remote = { ...original, effectsByLB };
    const syncedStore = {
      getMany: async () => ({ synced_cards: [remote] }),
    };
    const repo = new GameRepository({ syncedStore, localStorage: null });
    await repo.init();
    const card = repo.getSupportCard(original.id);
    expect(card.effectsByLB[4]).toMatchObject({
      trainingBonus: 12,
      initialStats: { Speed: 30, Stamina: 30, Power: 30, Guts: 30, Wit: 30 },
    });
    expect(card.effectsByLB[0].initialStats).toEqual(original.effectsByLB[0].initialStats);
    expect(remote.effectsByLB[4].initialStats).toBeUndefined();

    // A new sync can provide its own values, including explicitly having no bonuses.
    effectsByLB[4].initialStats = { Stamina: 35 };
    effectsByLB[0].initialStats = {};
    repo.loadData({ synced_cards: [remote] });
    expect(repo.getSupportCard(original.id).effectsByLB[4].initialStats).toEqual({ Stamina: 35 });
    expect(repo.getSupportCard(original.id).effectsByLB[0].initialStats).toEqual({});
  });

  it('mantém os dados locais intactos quando fetchRemoteUpdates falha', async () => {
    const repo = new GameRepository();
    await repo.init();
    const initialUmas = repo.getAllUmas().length;
    const initialCards = repo.getAllSupportCards().length;
    const initialMeta = repo.getMeta();

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('Network offline'));

    const result = await repo.fetchRemoteUpdates();

    expect(fetchSpy).toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
    expect(repo.getAllUmas().length).toBe(initialUmas);
    expect(repo.getAllSupportCards().length).toBe(initialCards);
    expect(repo.getMeta()).toEqual(initialMeta);
    expect(localStorage.getItem('synced_umas')).toBeNull();
    expect(localStorage.getItem('synced_cards')).toBeNull();

    warnSpy.mockRestore();
  });
});
