const BANDS = [[0.95, 'SS'], [0.85, 'S'], [0.7, 'A'], [0.55, 'B']];

export function tierByReference(value, reference) {
  if (!Number.isFinite(value) || !Number.isFinite(reference) || reference <= 0) return 'C';
  return BANDS.find(([min]) => value / reference >= min)?.[1] ?? 'C';
}

export function buildSupportCardTiers(engine, cards, { cardType, distance, style, limitBreak }) {
  return rankByScore(cards.filter((card) => card.cardType === cardType)
    .map(({ id }) => engine.evaluateCardComplete(id, { distance, style, uncapOverride: limitBreak }))
    .filter(Boolean));
}

function rankByScore(entries) {
  const ranks = entries.filter(({ overallScore }) => Number.isFinite(overallScore))
    .sort((a, b) => b.overallScore - a.overallScore || a.cardId.localeCompare(b.cardId));
  const leader = ranks[0]?.overallScore;
  return ranks.map((row, i) => ({ ...row, rank: i + 1, tier: tierByReference(row.overallScore, leader) }));
}

export function buildObservedUmaTiers(repo, snapshot, division) {
  const entries = (snapshot.divisions[division] ?? [])
    .map((row) => ({ ...row, master: repo.getUma(row.umaId) }))
    .filter(({ master, teams }) => master && Number.isInteger(teams) && teams > 0 && teams <= snapshot.teams)
    .sort((a, b) => b.teams - a.teams || a.umaId.localeCompare(b.umaId));
  const leader = entries[0]?.teams;
  return entries.map((row, i) => ({ ...row, rank: i + 1, tier: tierByReference(row.teams, leader) }));
}

export function buildCommunitySupportRows(cards, sample) {
  const lookup = new Map(cards.map((card) => [card.id, card]));
  if (!Number.isInteger(sample.decks) || sample.decks <= 0) return [];
  return [...sample.cards].sort(([idA, countA], [idB, countB]) => countB - countA || idA - idB)
    .map(([id, count], index) => ({
      master: lookup.get('card_' + id),
      rank: index + 1,
      count,
      share: count / sample.decks,
    }))
    .filter(({ master, count }) => master && Number.isInteger(count) && count > 0 && count <= sample.decks);
}
