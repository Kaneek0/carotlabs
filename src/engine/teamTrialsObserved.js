import { getUmaCharacterKey } from './cardScoring';
import { solveMaxWeightAssignment } from './hungarian';

export function getObservedTeamTrialsLineup(repo, snapshot) {
  const slots = Object.keys(snapshot.divisions).flatMap((key) => [key, key, key]);
  const observedByDivision = {};
  const bestPerDivision = {};
  const characters = new Set();

  for (const [key, entries] of Object.entries(snapshot.divisions)) {
    const best = new Map();
    bestPerDivision[key] = best;
    observedByDivision[key] = new Map();
    for (const entry of entries) {
      const master = repo.getUma(entry.umaId);
      const identity = getUmaCharacterKey(master);
      if (!identity || entry.teams <= 0 || entry.teams > snapshot.teams) continue;
      const candidate = { ...entry, master, identity };
      observedByDivision[key].set(entry.umaId, candidate);
      const prev = best.get(identity);
      if (!prev || candidate.teams > prev.teams) best.set(identity, candidate);
      characters.add(identity);
    }
  }

  const roster = Array.from(characters).sort();
  const weights = slots.map((key) => roster.map((identity) => {
    const candidate = bestPerDivision[key].get(identity);
    // Fill as many legal slots as possible, then maximize observed appearances.
    return candidate ? snapshot.teams * slots.length + 1 + candidate.teams : 0;
  }));
  const { assignments } = solveMaxWeightAssignment(weights);
  const lineup = Object.fromEntries(Object.keys(snapshot.divisions).map((key) => [key, []]));
  for (const { row, col } of assignments) {
    const key = slots[row];
    lineup[key].push(bestPerDivision[key].get(roster[col]));
  }
  for (const selected of Object.values(lineup)) {
    selected.sort((a, b) => b.teams - a.teams || a.umaId.localeCompare(b.umaId));
  }
  return { lineup, observedByDivision };
}
