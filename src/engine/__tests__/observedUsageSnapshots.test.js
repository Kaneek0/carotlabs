import { expect, it } from 'vitest';
import umaUsage from '../../data/team_trials_global_usage.json';
import cardUsage from '../../data/community_support_usage.json';

it('observed Uma usage counts complete team-weeks and preserves all known variants', () => {
  expect(umaUsage.weeks.length).toBeGreaterThanOrEqual(5);
  expect(umaUsage.teams).toBe(umaUsage.weeks.reduce((sum, week) => sum + week.teams, 0));
  expect(umaUsage.weeks.every(week => week.teams === 100 && week.observations === 1500)).toBe(true);
  expect(umaUsage.observations).toBe(umaUsage.teams * 15);
  expect(umaUsage.distinctTrainers).toBeLessThanOrEqual(umaUsage.teams);
  expect(JSON.stringify(umaUsage)).not.toContain('viewer_id');
  for (const [division, rows] of Object.entries(umaUsage.divisions)) {
    expect(rows.length).toBeGreaterThan(12);
    expect(new Set(rows.map(r => r.umaId)).size).toBe(rows.length);
    expect(rows.reduce((sum, row) => sum + row.teams, 0) + (umaUsage.unknownCardObservations[division] || 0)).toBe(umaUsage.teams * 3);
    for (const row of rows) {
      expect(row.teams).toBeGreaterThan(0);
      expect(row.teams).toBeLessThanOrEqual(umaUsage.teams);
      expect(Object.values(row.styles).reduce((sum, n) => sum + n, 0)).toBeLessThanOrEqual(row.teams);
      if (row.style) expect(row.styleCount).toBe(Math.max(...Object.values(row.styles)));
    }
  }
});

it('contains valid card usage by 30/90 days, scenario and career versus team trials', () => {
  expect(Object.keys(cardUsage.periods)).toEqual(['30', '90']);
  for (const period of Object.values(cardUsage.periods)) {
    expect(Object.keys(period).sort()).toEqual(['1','2','3','4','5','all']);
    for (const bucket of Object.values(period)) {
      expect(Number.isFinite(Date.parse(bucket.updated))).toBe(true);
      for (const sample of [bucket.careers, bucket.teamTrials]) {
        expect(Number.isInteger(sample.decks)).toBe(true);
        expect(new Set(sample.cards.map(card => card[0])).size).toBe(sample.cards.length);
        expect(sample.cards.every(([id, n]) => Number.isInteger(id) && n > 0 && n <= sample.decks)).toBe(true);
      }
    }
  }
  expect(cardUsage.periods['90'].all.teamTrials.decks).toBeGreaterThanOrEqual(cardUsage.periods['30'].all.teamTrials.decks);
});
