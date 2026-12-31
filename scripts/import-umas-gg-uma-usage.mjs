import { writeFile, rename } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
const API = 'https://umas.gg/api/v1/tt/builds';
const terms = process.argv.slice(2).filter(term => /^\d{8}$/.test(term)).sort().reverse();
if (!terms.length || terms.length > 8 || new Set(terms).size !== terms.length) throw Error('Informe até 8 semanas distintas YYYYMMDD.');
const divisions = ['turfShort','turfMile','turfMedium','turfLong','dirt'];
const styles = ['Front Runner','Pace Chaser','Late Surger','End Closer'];
const divs = Object.fromEntries(divisions.map(d => [d,new Map()]));
const weeks = [], viewerIds = new Set();
let observations = 0;
const unknownCardObservations = Object.fromEntries(divisions.map(d => [d,0]));
for (const term of terms) {
  const ranks = new Set(), slots = new Set(), uniqueTeamVariants = new Set(), teamCounts = new Map();
  let total, capturedAt, count = 0;
  for (let page = 1; ; page++) {
    const url = new URL(API);
    url.search = new URLSearchParams({ term, page, per: 500 });
    const res = await fetch(url, { signal: AbortSignal.timeout(45000) });
    if (!res.ok) throw Error('HTTP ' + res.status + ' em ' + term + ' página ' + page);
    const data = await res.json();
    if (String(data.term_id) !== term || data.page !== page || !Array.isArray(data.builds) || !Number.isFinite(Date.parse(data.captured_at))) throw Error('Resposta divergente ' + term);
    if (page === 1) { total = data.total; capturedAt = data.captured_at; }
    if (total !== 1500 || data.total !== total || data.captured_at !== capturedAt) throw Error('Snapshot incompleto/instável ' + term);
    for (const row of data.builds) {
      const div = divisions[row.distance_type - 1];
      const style = styles[row.running_style - 1];
      const slotKey = [row.board_rank, row.distance_type, row.member_id].join('|');
      if (!div || !Number.isInteger(row.board_rank) || row.board_rank < 1 || row.board_rank > 100 || slots.has(slotKey) || !/^\d{1,12}$/.test(String(row.viewer_id)) || Number(row.viewer_id) <= 0) throw Error('Slot inválido ' + term);
      slots.add(slotKey); ranks.add(row.board_rank); viewerIds.add(String(row.viewer_id)); count++;
      const teamKey = [row.board_rank, div].join('|');
      teamCounts.set(teamKey, (teamCounts.get(teamKey) || 0) + 1);
      if (!Number.isInteger(row.card_id) || row.card_id <= 0) { unknownCardObservations[div]++; continue; }
      const variantKey = [row.board_rank, div, row.card_id].join('|');
      if (uniqueTeamVariants.has(variantKey)) throw Error('Versão duplicada numa equipe/divisão ' + term);
      uniqueTeamVariants.add(variantKey);
      const entry = divs[div].get(row.card_id) || { teams: 0, styles: {} };
      entry.teams++;
      if (style) entry.styles[style] = (entry.styles[style] || 0) + 1;
      divs[div].set(row.card_id, entry);
    }
    if (count >= total) break;
    await pause(350);
  }
  if (count !== 1500 || ranks.size !== 100 || teamCounts.size !== 500 || [...teamCounts.values()].some(n => n !== 3)) throw Error('Semana incompleta: ' + term);
  observations += count;
  weeks.push({ term: term.slice(0,4)+'-'+term.slice(4,6)+'-'+term.slice(6), capturedAt, teams: ranks.size, observations: count });
  console.log(term, 'equipes', ranks.size, 'observações', count);
  await pause(350);
}
const teams = weeks.length * 100;
const result = {
  term: weeks[0].term,
  termStart: weeks.at(-1).term,
  collectedOn: new Date().toISOString().slice(0,10),
  collectedAt: new Date().toISOString(),
  region: 'Global',
  sourceUrl: 'https://umas.gg/team-trials?view=meta',
  apiDocsUrl: 'https://umas.gg/api-docs',
  teams, teamsPerWeek: 100, weeks, observations,
  distinctTrainers: viewerIds.size, unknownCardObservations,
  methodology: 'Top 100 oficial de cada semana; denominador equipe-semana. O mesmo treinador pode reaparecer em semanas distintas. Cada variante conta no máximo uma vez por divisão em cada equipe-semana. Todas as variantes observadas, inclusive não disponíveis no catálogo local; sem IDs individuais. Estilo é o mais frequente entre estilos conhecidos, não taxa de vitória.',
  divisions: Object.fromEntries(divisions.map(div => [div, [...divs[div]].sort((a,b) => b[1].teams-a[1].teams || a[0]-b[0]).map(([id,data]) => {
    const ranking = Object.entries(data.styles).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]));
    return { umaId: 'uma_'+id, teams: data.teams, style: ranking[0]?.[0] || null, styleCount: ranking[0]?.[1] || 0, styles: data.styles };
  })]))
};
const temp = new URL('../src/data/team_trials_global_usage.json.tmp', import.meta.url);
await writeFile(temp, JSON.stringify(result,null,2)+'\n');
await rename(temp, new URL('../src/data/team_trials_global_usage.json',import.meta.url));
console.log(JSON.stringify({ teams, distinctTrainers: viewerIds.size, observations, variants: Object.fromEntries(divisions.map(div=>[div,divs[div].size])) }));
