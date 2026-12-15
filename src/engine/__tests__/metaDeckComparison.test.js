import { beforeAll, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import { findExplicitMetaEntry, matchMetaDeckSlots } from '../metaCompare';
import { scoreDeckComponents } from '../deckScore';

const context = {
  umaId: 'uma_100701', scenarioId: 'scenario_grandmasters',
  distance: 'Sprint', style: 'FrontRunner', surface: 'Turf', goalMode: 'career',
};
let repo;
let engine;
beforeAll(async () => {
  repo = new GameRepository();
  await repo.init();
  engine = new RecommendationEngine(repo);
});

function reference(ownedCards, style = context.style) {
  return engine.generateMetaReferenceDeck(
    context.umaId, context.scenarioId, context.distance, style,
    context.surface, context.goalMode, ownedCards, { preferCurated: true }
  );
}

it('keeps the curated six cards fixed when inventory changes and compares those same cards', () => {
  const curated = findExplicitMetaEntry({ ...context, exactContext: true });
  const empty = reference([]);
  expect(empty.sourceMode).toBe('explicit_meta');
  expect(empty.cards.map((c) => c.cardId)).toEqual(curated.keyCardIds);
  const owned = { cardId: curated.keyCardIds[0], uncapLevel: 1, cardLevel: 31 };
  const meta = reference([owned]);
  expect(meta.cards.map((c) => c.cardId)).toEqual(curated.keyCardIds);
  expect(meta.cards[0].ownedInstance).toEqual(owned);
  const player = { ...meta.cards[0], ...owned, isRental: false };
  const comparison = engine.compareToMeta({ recommendedDeck: [player] }, meta, {
    ...context, fixedReference: true, ownedCards: [owned],
  });
  expect(comparison.missingKeyCards.map((c) => c.cardId)).toEqual(curated.keyCardIds.slice(1));
  expect(comparison.matchedKeyCards).toHaveLength(1);
});

it('does not label an unmatched style as curated meta', () => {
  expect(reference([], 'NoCuratedStyle').sourceMode).toBe('app_ideal_fallback');
});

it('pairs exact cards before same-type alternatives, without reusing cards or inventing rentals', () => {
  const card = (cardId, type, isRental = false) => ({ cardId, master: { cardType: type }, isRental });
  const ref = [card('a', 'Speed'), card('b', 'Speed'), card('g', 'Group'), card('p', 'Power')];
  const player = [card('b', 'Speed'), card('c', 'Speed'), card('g', 'Group', true)];
  const rows = matchMetaDeckSlots(ref, player);
  expect(rows.map((r) => [r.player?.cardId, r.match])).toEqual([
    ['c', 'type'], ['b', 'exact'], ['g', 'exact'], [undefined, null],
  ]);
  expect(rows.filter((r) => r.player?.isRental)).toHaveLength(1);
});

it('preserves an unchanged Link bonus and subtracts it only when it is removed', () => {
  const before = scoreDeckComponents({ training: 100, synergy: 30, coverage: 10, link: 120, meta: 28 });
  const keep = scoreDeckComponents({ training: 104, synergy: 30, coverage: 10, link: 120, meta: 28 });
  const remove = scoreDeckComponents({ training: 104, synergy: 30, coverage: 10, link: 0, meta: 28 });
  expect(keep - before).toBe(4);
  expect(remove - keep).toBe(-120);
});

it.each([1, 2, 0])('prioritizes the legal curated deck with %i meta cards missing', (missingCount) => {
  const style = 'PaceChaser';
  const curated = findExplicitMetaEntry({ ...context, style, exactContext: true });
  expect(curated.id).toBe('gm_sprint_pace_career');
  const absent = ['card_30130', 'card_30137'].slice(0, missingCount);
  expect(curated.keyCardIds).toContain('card_30130');
  const ownedMeta = curated.keyCardIds.filter((id) => !absent.includes(id));
  const ownedCards = [...ownedMeta, 'card_30020', 'card_30114', 'card_20023'].map((cardId) => ({
    cardId, uncapLevel: 1, cardLevel: 31,
  }));
  const { primaryDeck, decks } = engine.generateBestDecks(
    { ownedCards, ownedUmas: [] }, context.umaId, context.scenarioId, context.distance,
    style, context.surface, context.goalMode, { preferCurated: true }
  );
  expect(primaryDeck.id).toBe('curated_inventory');
  expect(primaryDeck.recommendedDeck).toHaveLength(6);
  const rentals = primaryDeck.recommendedDeck.filter((c) => c.isRental);
  expect(rentals).toHaveLength(1);
  expect(missingCount ? absent : ownedMeta).toContain(rentals[0].cardId);
  if (missingCount === 1) {
    expect(rentals[0].cardId).toBe('card_30130');
    expect(repo.getSupportCard(rentals[0].cardId).name).toContain('K.S.Miracle');
  }
  const owned = primaryDeck.recommendedDeck.filter((c) => !c.isRental);
  expect(owned).toHaveLength(5);
  expect(owned.every((c) => c.uncapLevel === 1 && c.cardLevel === 31)).toBe(true);
  if (missingCount > 0) expect(owned.find((c) => c.cardId === 'card_30101')).toBeDefined();
  expect(owned.map((c) => c.cardId)).toEqual(expect.arrayContaining(
    ownedMeta.filter((id) => id !== rentals[0].cardId)
  ));
  expect(decks[0].rank).toBe(1);
});
