import { describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { executeTeamTrialsJob } from '../teamTrialsRunner';

describe('Catalog refresh and persistent Team Trials worker', () => {
  it('publishes independent catalog identities without losing original data', async () => {
    const repo = new GameRepository({ localStorage: null });
    await repo.init();
    const fork = repo.forkSnapshot();
    const original = repo.getUma('uma_100201');
    fork.loadData({ synced_umas: [{ ...original, name: 'Synced new name' }] });
    expect(fork.getUma(original.id).name).toBe('Synced new name');
    expect(repo.getUma(original.id).name).toBe(original.name);
    expect(fork.getAllSupportCards()).toHaveLength(repo.getAllSupportCards().length);
    expect(fork.getScenario('scenario_grandmasters')).toEqual(repo.getScenario('scenario_grandmasters'));
  });

  it('updates worker catalog and computed recommendations when overlay counts stay the same', async () => {
    const repo = new GameRepository({ localStorage: null });
    await repo.init();
    const uma = repo.getUma('uma_100201');
    const card = repo.getSupportCard('card_30028');
    const inventory = {
      ownedUmas: [{ umaId: uma.id, starUnlock: 4, potentialLevel: 5 }],
      ownedCards: [{ cardId: card.id, uncapLevel: 4, cardLevel: 50 }],
      ownedParents: [],
    };
    const makePayload = (tag, bonus) => ({
      inventory, scenarioId: 'scenario_grandmasters', styleOverrides: {},
      syncedData: {
        synced_umas: [{ ...uma, name: 'Uma ' + tag }],
        synced_cards: [{
          ...card, name: 'Support ' + tag + ' (SSR)',
          effectsByLB: { ...card.effectsByLB, 4: { ...card.effectsByLB[4], trainingBonus: bonus } },
        }],
        synced_meta: { appVersion: '1.0.0' },
      },
    });
    const first = await executeTeamTrialsJob(makePayload('Alpha', 10));
    const second = await executeTeamTrialsJob(makePayload('Beta', 70));
    expect(first.bestUmasRanking[0].master.name).toBe('Uma Alpha');
    expect(second.bestUmasRanking[0].master.name).toBe('Uma Beta');
    expect(second.bestCardsRanking[0].master.name).toBe('Support Beta (SSR)');
    expect(second.bestCardsRanking[0].basePower).toBeGreaterThan(first.bestCardsRanking[0].basePower);
    expect(second.trainingStyleRecommendation.best.examples[0].name).toBe('Uma Beta');
  });
});
