import { describe, expect, it, vi } from 'vitest';
import { buildCommunitySupportRows, buildObservedUmaTiers, buildSupportCardTiers } from './metaTierLists';

describe('tier lists por contexto', () => {
  it('pontua no mesmo LB e no mesmo tipo, separa faixas e preserva empates no tier', () => {
    const scores = { a: 100, b: 84, c: 84, d: 53, x: 120 };
    const engine = { evaluateCardComplete: vi.fn((id) => ({ cardId: id, overallScore: scores[id] })) };
    const cards = Object.keys(scores).map((id) => ({ id, cardType: id === 'x' ? 'Guts' : 'Speed' }));
    const rankings = buildSupportCardTiers(engine, cards, { cardType: 'Speed', distance: 'Mile', style: 'PaceChaser', limitBreak: 1 });
    expect(rankings.map((row) => [row.cardId, row.tier])).toEqual([['a', 'SS'], ['b', 'A'], ['c', 'A'], ['d', 'C']]);
    expect(engine.evaluateCardComplete).toHaveBeenCalledTimes(4);
    expect(engine.evaluateCardComplete).toHaveBeenCalledWith('b', { distance: 'Mile', style: 'PaceChaser', uncapOverride: 1 });
  });

  it('usa somente aparições válidas da divisão observada, sem confundir versões', () => {
    const repo = { getUma: (id) => id === 'unknown' ? null : { id } };
    const snapshot = { teams: 100, divisions: { turfMile: [
      { umaId: 'a-2', teams: 18 }, { umaId: 'a-1', teams: 20 }, { umaId: 'unknown', teams: 99 },
      { umaId: 'invalid', teams: 101 }, { umaId: 'unused', teams: 0 },
    ], dirt: [{ umaId: 'c', teams: 50 }] } };
    expect(buildObservedUmaTiers(repo, snapshot, 'turfMile').map((row) => [row.umaId, row.tier]))
      .toEqual([['a-1', 'SS'], ['a-2', 'S']]);
    expect(buildObservedUmaTiers(repo, snapshot, 'dirt').map((row) => row.umaId)).toEqual(['c']);
    expect(buildObservedUmaTiers(repo, snapshot, 'missing')).toEqual([]);
  });
});

it('calcula presença sobre todos os decks, mesmo se a carta líder não estiver no catálogo local', () => {
  const fixture = [{ id: 'card_30001' }, { id: 'card_30002' }];
  const sample = { decks: 200, cards: [[30001,20], [39999,70], [30002,30]] };
  expect(buildCommunitySupportRows(fixture, sample)).toEqual([
    { master: fixture[1], rank: 2, count: 30, share: 0.15 },
    { master: fixture[0], rank: 3, count: 20, share: 0.1 },
  ]);
  expect(buildCommunitySupportRows(fixture, { decks: 0, cards: [] })).toEqual([]);
});
