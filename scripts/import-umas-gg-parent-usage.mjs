import { readFile, writeFile } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';

const api = 'https://umas.gg/api/v1/tt/builds';
const term = process.argv.find((s) => /^\d{8}$/.test(s));
if (!term) throw new Error('Informe a segunda-feira da semana completa (YYYYMMDD).');
const master = JSON.parse(await readFile(new URL('../src/data/game_master.json', import.meta.url)));
const skills = JSON.parse(await readFile(new URL('../src/data/skill_meta.json', import.meta.url)));
const inheritedByUma = new Map();
const inheritedNames = {};
const inheritedByUnique = new Map();
for (const record of Object.values(skills.byId)) {
  if (record.rarity === 'white' && /^9\d{5}$/.test(record.id) && /^1\d{4,5}$/.test(record.groupId)) {
    inheritedByUnique.set(record.groupId, Number(record.id));
  }
}
for (const uma of master.umas) {
  const uniqueId = skills.byName[String(uma.uniqueSkillName || '').trim().toLowerCase().replace(/\s+/g, ' ')];
  const inheritedId = inheritedByUnique.get(uniqueId);
  if (inheritedId) {
    inheritedByUma.set(Number(uma.rawId), inheritedId);
    inheritedNames[uma.id] = skills.byId[inheritedId].name;
  }
}

const groupMap = new Map();
const seen = new Set();
const totals = new Set();
const rawParentIds = new Set();
const directPositions = new Set([10, 20]);
let capturedAt;
let fetched = 0;
let complete = 0;
let total;
function accumulate(key, directParents, sk) {
  if (!groupMap.has(key)) groupMap.set(key, { builds: 0, knownBuilds: 0, parents: new Map() });
  const group = groupMap.get(key);
  group.builds++;
  if (!directParents) return;
  group.knownBuilds++;
  for (const id of directParents) {
    const inherited = inheritedByUma.get(id);
    const value = group.parents.get(id) || [0, inherited ? 0 : null];
    value[0]++;
    if (inherited && sk.has(inherited)) value[1]++;
    group.parents.set(id, value);
  }
}
for (let page = 1; ; page++) {
  const response = await fetch(api + '?' + new URLSearchParams({ term, page, per: 500 }), { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error('umas.gg: HTTP ' + response.status + ' / página ' + page);
  const data = await response.json();
  if (String(data.term_id) !== term || data.page !== page || !Array.isArray(data.builds) || !Number.isFinite(Date.parse(data.captured_at))) throw new Error('Resposta inválida.');
  if (page === 1) { total = data.total; capturedAt = data.captured_at; }
  if (data.total !== total || data.captured_at !== capturedAt || total !== 1500) throw new Error('A semana não contém 1.500 builds estáveis.');
  for (const b of data.builds) {
    const d = b.distance_type;
    const s = b.running_style;
    const c = b.card_id;
    const key = [b.board_rank, d, b.member_id].join('|');
    if (seen.has(key) || !Number.isInteger(b.board_rank) || b.board_rank < 1 || b.board_rank > 100 || ![1,2,3,4,5].includes(d) || ![1,2,3,4].includes(s) || !Number.isInteger(c) || c <= 0) throw new Error('Build inválida / duplicada.');
    seen.add(key);
    totals.add(b.board_rank);
    fetched++;
    const slots = Array.isArray(b.inheritance) ? b.inheritance.filter((p) => directPositions.has(p.position_id) && Number.isInteger(p.card_id) && p.card_id > 0) : [];
    const parentIds = slots.length === 2 && new Set(slots.map((p) => p.position_id)).size === 2 && new Set(slots.map((p) => p.card_id)).size === 2 ? slots.map((p) => p.card_id) : null;
    if (parentIds) {
      complete++;
      for (const id of parentIds) rawParentIds.add(id);
    }
    const learned = new Set((b.skills || []).map((sk) => sk.id));
    accumulate(String(d), parentIds, learned);
    accumulate([d,s].join('|'), parentIds, learned);
    accumulate([d,s,c].join('|'), parentIds, learned);
  }
  console.log('Página', page, 'builds', fetched, 'linhagens completas', complete);
  if (fetched >= total) break;
  await pause(350);
}
if (fetched !== total || totals.size !== 100 || complete < 0.75 * total) throw new Error('Amostra incompleta; manter snapshot anterior.');
const groups = {};
for (const [key, group] of groupMap) {
  // Small trainee groups are deliberately excluded: unreliable context.
  if (key.split('|').length === 3 && group.knownBuilds < 10) continue;
  groups[key] = {
    builds: group.builds,
    knownBuilds: group.knownBuilds,
    parents: [...group.parents.entries()].sort((a,b) => b[1][0] - a[1][0] || a[0] - b[0]).map(([id,[n, learned]]) => [`uma_${id}`, n, learned]),
  };
}
const result = {
  region: 'Global',
  source: 'Data: umas.gg',
  sourceUrl: 'https://umas.gg/team-trials?view=meta',
  apiDocsUrl: 'https://umas.gg/api-docs',
  apiEndpoint: api,
  term: term.slice(0,4) + '-' + term.slice(4,6) + '-' + term.slice(6),
  capturedAt,
  collectedAt: new Date().toISOString(),
  teams: totals.size,
  builds: fetched,
  knownBuilds: complete,
  parentCount: rawParentIds.size,
  directPositions: [...directPositions],
  denominator: 'Builds com dois pais diretos identificados. Cada pai conta uma vez por build; avós excluídos. Última coluna: builds em que a versão herdada da Unique do pai aparece entre as skills compradas, ou null sem mapeamento. Não mede taxa de vitória nem ativação.',
  inheritedNames,
  groups,
};
await writeFile(new URL('../src/data/team_trials_parent_usage.json', import.meta.url), JSON.stringify(result) + '\n');
console.log('Snapshot:', complete, '/', fetched, 'builds; grupos:', Object.keys(groups).length, 'pais:', rawParentIds.size);
