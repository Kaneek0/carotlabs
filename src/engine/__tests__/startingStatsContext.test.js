import { beforeAll, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import { getCardPowerBreakdown } from '../cardScoring';
import snapshot from '../../data/team_trials_deck_usage.json';
import careerSnapshot from '../../data/community_support_usage.json';

const fukuId = 'card_30078';
const umaId = 'uma_103201';
const mediumPace = { style: 'PaceChaser' };
const totals = (value) => Object.values(value).reduce((sum, v) => sum + v, 0);
const inventoryFixture = '30137:4 30010:3 30134:1 30019:0 30028:1 30120:0 30078:4 30130:0 30016:0 30007:1 30126:2 20048:4 20041:1 30070:3 30011:4 30020:2 30097:1 30127:1 20004:4 30027:4 30041:0 30047:1 30056:1 30063:3 30077:0 30081:1 30088:4 30118:2 30119:1 30132:1';
const options = { observedTeamTrials: true, observedDeckSnapshot: snapshot, observedCareer: true, careerUsageSnapshot: careerSnapshot, skipAlternatives: true, skipParents: true };

function generate(engine, inventory, scenarioId, goalMode) {
  return engine.generateBestDecks(inventory, umaId, scenarioId, 'Medium', 'PaceChaser', 'Turf', goalMode, options);
}
function ownsOrBorrows(deck, cardId) {
  return deck.recommendedDeck.some(c => c.cardId === cardId);
}

describe('Contextual starting-stat value', () => {
  let repo, engine;
  beforeAll(async () => {
    repo = new GameRepository();
    await repo.init();
    engine = new RecommendationEngine(repo);
  });

  it('values the actual five starting attributes by LB without counting an old fixed unique twice', () => {
    const at = (lb) => engine.getCardPowerBreakdown({ cardId: fukuId, uncapLevel: lb }, 'Medium');
    const lb0 = at(0), mlb = at(4);
    expect(totals(lb0.stats.initialStats)).toBe(50);
    expect(totals(mlb.stats.initialStats)).toBe(150);
    expect(mlb.contributions.initialStats).toBeGreaterThan(lb0.contributions.initialStats);
    expect(mlb.stats.trainingBonus).toBe(10);
    expect(mlb.stats.initialStatGauge).toBe(20);
    expect(mlb.stats.failureProtection).toBe(10);
    expect(mlb.stats.energyCostReduction).toBe(10);
  });

  it('applies the same heuristic to an arbitrary card with initial attributes, not a hard-coded card id', () => {
    const synthetic = { id: 'card_example', rarity: 'SR', cardType: 'Power', effectsByLB: { 4: { initialStats: { Speed: 30, Power: 40, Wit: 20 } } } };
    const ctx = { repo: { getSupportCard: () => synthetic } };
    const score = (scenarioId, goalMode) => getCardPowerBreakdown.call(ctx, { cardId: synthetic.id, uncapLevel: 4 }, 'Medium', null, { ...mediumPace, scenarioId, goalMode });
    const ordinary = score('scenario_grandmasters', 'career');
    const track = score('scenario_mnt', 'career');
    const trials = score('scenario_grandmasters', 'team_trials');
    const cm = score('scenario_grandmasters', 'champions_meeting');
    expect(totals(track.stats.initialStats)).toBe(90);
    expect(track.contributions.initialStats).toBeGreaterThan(trials.contributions.initialStats);
    expect(trials.contributions.initialStats).toBeGreaterThan(ordinary.contributions.initialStats);
    expect(cm.contributions.initialStats).toBe(ordinary.contributions.initialStats);
  });

  it('actually recommends the starting-stat specialist in Trackblazer in a realistic large catalog', () => {
    const inventory = {
      ownedUmas: [{ umaId, starUnlock: 3, potentialLevel: 5 }],
      ownedCards: repo.getAllSupportCards().filter(c => c.rarity === 'SSR').map(c => ({ cardId: c.id, uncapLevel: 4 })),
    };
    for (const goal of ['career', 'team_trials']) {
      const out = generate(engine, inventory, 'scenario_mnt', goal);
      expect(out.primaryDeck.recommendedDeck).toHaveLength(6);
      expect(ownsOrBorrows(out.primaryDeck, fukuId)).toBe(true);
    }
  });

  it('considers Fuku in Team Trials when her LB competes with the actual inventory rather than forcing her always', () => {
    const inventory = (fukuLb) => ({
      ownedUmas: [{ umaId, starUnlock: 3, potentialLevel: 5 }],
      ownedCards: inventoryFixture.split(' ').map(entry => {
        const [id, lb] = entry.split(':');
        return { cardId: 'card_' + id, uncapLevel: id === '30078' ? fukuLb : Number(lb) };
      }),
    });
    const low = generate(engine, inventory(0), 'scenario_grandmasters', 'team_trials');
    const high = generate(engine, inventory(4), 'scenario_grandmasters', 'team_trials');
    expect(ownsOrBorrows(low.primaryDeck, fukuId)).toBe(false);
    expect(ownsOrBorrows(high.primaryDeck, fukuId)).toBe(true);
  });
});