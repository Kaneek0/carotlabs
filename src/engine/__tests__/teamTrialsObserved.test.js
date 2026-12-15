import { beforeAll, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { getObservedTeamTrialsLineup } from '../teamTrialsObserved';
import snapshot from '../../data/team_trials_global_usage.json';

let repo;
beforeAll(async () => {
  repo = new GameRepository();
  await repo.init();
});

it('builds 15 legal slots using actual Global variants and usage counts', () => {
  const { lineup, observedByDivision } = getObservedTeamTrialsLineup(repo, snapshot);
  const selected = Object.values(lineup).flat();
  expect(Object.keys(lineup)).toEqual(['turfShort', 'turfMile', 'turfMedium', 'turfLong', 'dirt']);
  expect(Object.values(lineup).map((slots) => slots.length)).toEqual([3, 3, 3, 3, 3]);
  expect(new Set(selected.map((u) => u.identity)).size).toBe(15);
  for (const [key, rows] of Object.entries(lineup)) {
    expect(rows.every((u) => observedByDivision[key].get(u.umaId) === u)).toBe(true);
    expect(rows.every((u) => u.teams > 0 && u.teams <= snapshot.teams)).toBe(true);
  }
});

it('chooses globally, rather than choosing the most frequent duplicate in the first division', () => {
  const lookup = { a1: { name: 'A' }, a2: { name: 'A' }, b: { name: 'B' },
    c: { name: 'C' }, d: { name: 'D' }, e: { name: 'E' }, f: { name: 'F' } };
  const pair = (umaId, teams) => ({ umaId, teams });
  const observed = { teams: 100, divisions: {
    one: [pair('a1', 90), pair('b', 89), pair('c', 88), pair('d', 87)],
    two: [pair('a2', 80), pair('e', 70), pair('f', 60), pair('missing', 99)],
  } };
  const { lineup } = getObservedTeamTrialsLineup({ getUma: (id) => lookup[id] }, observed);
  expect(lineup.one.map((u) => u.umaId)).toEqual(['b', 'c', 'd']);
  expect(lineup.two.map((u) => u.umaId)).toEqual(['a2', 'e', 'f']);
});
