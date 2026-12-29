import { getCardCharacterKeys, getUmaCharacterKey, cardConflictsWithUsedChars } from './cardScoring';

const STYLES = ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner'];
const DIVISIONS = [
  { key: 'turfShort', surface: 'Turf', distance: 'Sprint' },
  { key: 'turfMile', surface: 'Turf', distance: 'Mile' },
  { key: 'turfMedium', surface: 'Turf', distance: 'Medium' },
  { key: 'turfLong', surface: 'Turf', distance: 'Long' },
  { key: 'dirt', surface: 'Dirt', distance: 'Mile' },
];
const strong = (rank) => rank === 'A' || rank === 'S';
const OWN_SLOTS = 5;

// A read-only inventory comparison, not a forced lineup or a predicted match score.
// Compare actual owned card levels/LB + Team Trials synergy, for native A/S
// surface, distance and style. One character counts once per style; only
// legal distinct support characters count towards the five own slots.
export function recommendTeamTrialsTrainingStyle(engine, inventory, scenarioId) {
  const umas = (inventory.ownedUmas || []).map((instance) => ({
    instance, master: engine.repo.getUma(instance.umaId),
  })).filter((row) => row.master);
  const cards = (inventory.ownedCards || []).map((instance) => ({
    instance, master: engine.repo.getSupportCard(instance.cardId),
  })).filter((row) => row.master);
  if (!umas.length || !cards.length) return { best: null, reason: 'inventory', rankings: [] };

  const rankedContexts = new Map();
  const memoCache = { scoreCard: new Map(), synergy: new Map(), events: new Map() };
  const rankCards = (division, style) => {
    const key = division.key + '|' + style;
    if (!rankedContexts.has(key)) {
      const opponentContext = { distance: division.distance, styles: STYLES };
      const ranked = cards.map(({ instance, master }) => ({
        master, instance,
        score: engine.scoreCardForBuild(instance, master, {
          ...division, style, surface: division.surface, distance: division.distance,
          uma: null, goalMode: 'team_trials', scenarioId, opponentContext, memoCache,
        }).score,
      })).filter((c) => Number.isFinite(c.score) && c.score > 0)
        .sort((a, b) => b.score - a.score || a.master.id.localeCompare(b.master.id));
      rankedContexts.set(key, ranked);
    }
    return rankedContexts.get(key);
  };

  function ownCardFit(master, division, style) {
    const used = new Set([getUmaCharacterKey(master)]);
    const selected = [];
    for (const card of rankCards(division, style)) {
      if (cardConflictsWithUsedChars(card.master, used)) continue;
      getCardCharacterKeys(card.master).forEach((key) => used.add(key));
      selected.push(card);
      if (selected.length === OWN_SLOTS) break;
    }
    // Missing own slots count as zero; no unowned cards or assumed borrow.
    return {
      score: selected.reduce((sum, card) => sum + card.score, 0) / OWN_SLOTS,
      cardCount: selected.length,
      cards: selected.slice(0, 3).map(({ master: m, instance }) => ({
        id: m.id, name: m.name, uncapLevel: instance.uncapLevel, cardLevel: instance.cardLevel,
      })),
    };
  }

  const rankings = STYLES.map((style) => {
    const bestByCharacter = new Map();
    const divisions = new Set();
    for (const { instance, master } of umas) {
      if (!strong(master.styleAptitude?.[style])) continue;
      for (const division of DIVISIONS) {
        if (!strong(master.surfaceAptitude?.[division.surface]) ||
            !strong(master.distanceAptitude?.[division.distance])) continue;
        divisions.add(division.key);
        const support = ownCardFit(master, division, style);
        const suitability = engine.calculateUmaSuitability(instance, division.surface, division.distance, style);
        const key = getUmaCharacterKey(master) || master.id;
        const candidate = {
          umaId: master.id, name: master.name, title: master.title || '',
          surface: division.surface, distance: division.distance,
          aptitude: master.styleAptitude[style], suitability,
          ...support,
        };
        const old = bestByCharacter.get(key);
        if (!old || candidate.score > old.score ||
            (candidate.score === old.score && candidate.suitability > old.suitability)) {
          bestByCharacter.set(key, candidate);
        }
      }
    }
    const ready = [...bestByCharacter.values()].sort((a, b) => b.score - a.score || b.suitability - a.suitability);
    return {
      style,
      readyCount: ready.length,
      divisionCount: divisions.size,
      cardScore: ready.length ? ready.reduce((s, row) => s + row.score, 0) / ready.length : 0,
      examples: ready.slice(0, 3),
    };
  });
  const maxReady = Math.max(...rankings.map((r) => r.readyCount));
  const maxCardScore = Math.max(...rankings.map((r) => r.cardScore));
  if (!maxReady || maxCardScore <= 0) return { best: null, reason: 'aptitudes', rankings };
  // Distinct ready trainees (45%), division breadth (15%), relative owned
  // support strength (40%). Normalized to this inventory, not a win rate.
  for (const row of rankings) {
    row.index = row.readyCount
      ? 45 * row.readyCount / maxReady + 15 * row.divisionCount / DIVISIONS.length + 40 * row.cardScore / maxCardScore
      : 0;
  }
  rankings.sort((a, b) => b.index - a.index || b.readyCount - a.readyCount || b.cardScore - a.cardScore);
  return { best: rankings[0], rankings, reason: null };
}
