import { analyzeDeckPortfolio, buildUmaPortfolioProfile } from './deckPortfolio';
import { scoreDeckComponents, deckCardAdjustment } from './deckScore';
import { parentCoverageCount } from './parentTraining';
import { cardConflictsWithUsedChars, markCardCharsUsed } from './cardScoring';

export function eligibleSwapCards(repo, slots, targetSlot, pool) {
  const occupied = new Set(slots.filter((slot) => !slot.isEmpty).map((slot) => slot.cardId));
  const otherChars = new Set();
  slots.forEach((slot) => {
    if (slot.isEmpty || slot.bayNumber === targetSlot.bayNumber) return;
    const master = repo.getSupportCard(slot.cardId);
    if (master) markCardCharsUsed(master, otherChars);
  });
  const otherSupport = slots.some(slot => !slot.isEmpty && slot.bayNumber !== targetSlot.bayNumber &&
    ['Friend', 'Group'].includes(repo.getSupportCard(slot.cardId)?.cardType));
  const seen = new Set();
  return pool.filter((candidate) => {
    const master = repo.getSupportCard(candidate.cardId);
    if (!master || occupied.has(candidate.cardId) || seen.has(candidate.cardId) ||
        (otherSupport && ['Friend', 'Group'].includes(master.cardType)) ||
        cardConflictsWithUsedChars(master, otherChars)) return false;
    seen.add(candidate.cardId);
    return true;
  });
}

export function rankDeckSwapCards({ repo, slots, targetSlot, candidates, context = {}, currentScore = 0 }) {
  const current = slots.filter((slot) => !slot.isEmpty)
    .map((slot) => ({ ...slot, master: repo.getSupportCard(slot.cardId) }));
  const remaining = current.filter((slot) => slot.bayNumber !== targetSlot.bayNumber);
  const profiles = new Map();
  const umaProfile = buildUmaPortfolioProfile(context.uma, context.umaInstance, context);
  const goal = context.parentGoal;
  const baselineCoverage = parentCoverageCount(current, goal);
  const ranked = candidates.map((alt) => {
    const deck = [...remaining, { ...alt, master: repo.getSupportCard(alt.cardId), isRental: targetSlot.isRental }];
    const portfolio = analyzeDeckPortfolio({ ...context, deckCards: deck, umaProfile, cardProfilesById: profiles });
    const points = scoreDeckComponents({
      training: deck.reduce((sum, card) => sum + (card.trainingScore || 0), 0),
      synergy: deck.reduce((sum, card) => sum + (card.synergyScore || 0), 0),
      coverage: portfolio.netAdjustment,
      link: deck.some((card) => card.cardId === context.linkCardId) ? context.linkBonus : 0,
      adjustment: deckCardAdjustment(deck),
      synergyWeight: context.synergyWeight,
    });
    const coverage = parentCoverageCount(deck, goal);
    return { ...alt, projectedDeckScore: points, deckScoreDelta: points - currentScore,
      parentCoverageDelta: coverage - baselineCoverage, parentCoverage: coverage };
  });
  ranked.sort((a, b) => (goal?.skills?.length ? b.parentCoverage - a.parentCoverage : 0) ||
    b.deckScoreDelta - a.deckScoreDelta || (b.score || 0) - (a.score || 0) || a.cardId.localeCompare(b.cardId));
  return ranked.map((alt, index) => ({ ...alt, swapRank: index + 1 }));
}
