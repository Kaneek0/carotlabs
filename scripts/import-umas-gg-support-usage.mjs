import { setTimeout as pause } from 'node:timers/promises';
import { writeFile, rename } from 'node:fs/promises';

const endpoint = 'https://umas.gg/api/v1/stats/usage';
const scenarios = ['all', '1', '2', '3', '4', '5'];
const windows = [30, 90];

function readSample(rows, decks) {
  if (!Array.isArray(rows) || !Number.isInteger(decks) || decks < 0) throw new Error('Amostra inválida');
  const ids = new Set();
  for (const { id, n, share } of rows) {
    if (!Number.isInteger(id) || id <= 0 || ids.has(id) || !Number.isInteger(n) || n <= 0 || n > decks
      || !Number.isFinite(share) || Math.abs(n / decks - share) > 0.000051) {
      throw new Error('Carta inválida ou denominador divergente: ' + id);
    }
    ids.add(id);
  }
  return { decks, cards: rows.map(({ id, n }) => [id, n]) };
}

const result = {
  source: 'https://umas.gg/pt/stats/cards',
  region: 'Global',
  collectedAt: new Date().toISOString(),
  periods: {},
};
for (const days of windows) {
  result.periods[days] = {};
  for (const scenario of scenarios) {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({ scenario, days });
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('umas.gg: ' + response.status + ' (' + scenario + ')');
    const data = await response.json();
    if (String(data.scenario) !== scenario || Number(data.days) !== days
      || !Number.isFinite(Date.parse(data.updated)) || !data.tt || !data.careers) {
      throw new Error('Período ou cenário divergente: ' + scenario);
    }
    result.periods[days][scenario] = {
      updated: data.updated,
      careers: { ...readSample(data.supports, data.careers.decks), from: data.careers.from, to: data.careers.to },
      teamTrials: { ...readSample(data.tt.supports, data.tt.decks), teams: data.tt.teams, terms: data.tt.terms },
    };
    console.log(scenario, data.careers.decks, data.tt.decks, data.updated);
    await pause(260);
  }
}
const tmp = new URL('../src/data/community_support_usage.json.tmp', import.meta.url);
await writeFile(tmp, JSON.stringify(result) + '\n');
await rename(tmp, new URL('../src/data/community_support_usage.json', import.meta.url));
