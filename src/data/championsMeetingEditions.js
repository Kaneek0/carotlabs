import bundledCalendar from './champions_calendar.json';
import { validateRuntimeDataset } from '../engine/runtimeData';
// Global race windows are UTC. JP references never carry Global dates.
// History cross-check: https://mihonostudios.com/pt-br/champions-meeting
export const CM_CALENDAR_SOURCE = 'https://mihonostudios.com/pt-br/champions-meeting';
export const CM_OFFICIAL_PISCES = 'https://umamusume.com/news/1183/';
export const CM_PISCES_NOTICE = 'https://umamusume.gg/the-league-selection-period-for-the-champions-meeting-pisces-cup-has-begun-2/';
export const CM_GUIDE_SOURCE = 'https://mihonostudios.com/pt-br/champions-meeting/23';
export const CM_OFFICIAL_ARIES = 'https://umamusume.com/news/1237/';
export const CM_ARIES_NOTICE = 'https://umamusume.gg/the-race-event-champions-meeting-aries-cup-is-coming-in-mid-april/';
export const CM_ARIES_ESTIMATE_SOURCE = 'https://mihonostudios.com/database/events';

const globalHistory = [
  [1, 'Taurus Cup', '2025-08-21', '2025-08-27', 'Tokyo', 2400, 'Turf', 'Left', 'Spring', 'Sunny', 'Firm'],
  [2, 'Gemini Cup', '2025-09-11', '2025-09-17', 'Kyoto', 3200, 'Turf', 'Right', 'Spring', 'Sunny', 'Firm'],
  [3, 'Cancer Cup', '2025-10-10', '2025-10-16', 'Tokyo', 1600, 'Turf', 'Left', 'Summer', 'Sunny', 'Good'],
  [4, 'Leo Cup', '2025-11-03', '2025-11-09', 'Hanshin', 2200, 'Turf', 'Right', 'Summer', 'Sunny', 'Firm'],
  [5, 'Virgo Cup', '2025-11-20', '2025-11-26', 'Hanshin', 1600, 'Turf', 'Right', 'Fall', 'Sunny', 'Firm'],
  [6, 'Libra Cup', '2025-12-12', '2025-12-18', 'Kyoto', 3000, 'Turf', 'Right', 'Fall', 'Sunny', 'Firm'],
  [7, 'Scorpio Cup', '2026-01-01', '2026-01-07', 'Tokyo', 2000, 'Turf', 'Left', 'Fall', 'Rainy', 'Soft'],
  [8, 'Sagittarius Cup', '2026-01-23', '2026-01-29', 'Nakayama', 2500, 'Turf', 'Right', 'Winter', 'Sunny', 'Firm'],
  [9, 'Capricorn Cup', '2026-02-13', '2026-02-19', 'Chukyo', 1200, 'Turf', 'Left', 'Winter', 'Snowy', 'Soft'],
  [10, 'Aquarius Cup', '2026-03-06', '2026-03-12', 'Tokyo', 1600, 'Dirt', 'Left', 'Winter', 'Sunny', 'Firm'],
  [11, 'Pisces Cup', '2026-03-30', '2026-04-05', 'Hanshin', 3200, 'Turf', 'Right', 'Spring', 'Rainy', 'Heavy'],
  [12, 'Aries Cup', '2026-04-23', '2026-04-29', 'Nakayama', 2000, 'Turf', 'Right', 'Spring', 'Sunny', 'Firm'],
  [13, 'Taurus Cup', '2026-05-14', '2026-05-20', 'Tokyo', 2400, 'Turf', 'Left', 'Spring', 'Sunny', 'Firm'],
  [14, 'Gemini Cup', '2026-06-04', '2026-06-10', 'Tokyo', 1600, 'Turf', 'Left', 'Spring', 'Sunny', 'Firm'],
  [15, 'Cancer Cup', '2026-06-24', '2026-06-30', 'Hanshin', 2200, 'Turf', 'Right', 'Summer', 'Cloudy', 'Good'],
  [16, 'Leo Cup', '2026-07-15', '2026-07-21', 'Nakayama', 1200, 'Turf', 'Right', 'Summer', 'Sunny', 'Firm'],
  [17, 'Virgo Cup', '2026-08-08', '2026-08-14', 'Oi', 2000, 'Dirt', 'Right', 'Fall', 'Sunny', 'Good'],
  [18, 'Libra Cup', '2026-08-28', '2026-09-03', 'Hanshin', 1600, 'Turf', 'Right', 'Fall', 'Cloudy', 'Firm'],
  [19, 'Scorpio Cup', '2026-09-19', '2026-09-25', 'Kyoto', 2200, 'Turf', 'Right', 'Fall', 'Sunny', 'Firm'],
  [20, 'Sagittarius Cup', '2026-10-10', '2026-10-16', 'Nakayama', 2500, 'Turf', 'Right', 'Winter', 'Cloudy', 'Good'],
  [21, 'Capricorn Cup', '2026-10-31', '2026-11-06', 'Chukyo', 1200, 'Turf', 'Left', 'Winter', 'Sunny', 'Firm'],
  [22, 'Aquarius Cup', '2026-11-21', '2026-11-27', 'Tokyo', 1600, 'Dirt', 'Left', 'Winter', 'Snowy', 'Soft'],
  [23, 'Pisces Cup', '2026-12-18', '2026-12-24', 'Nakayama', 2000, 'Turf', 'Right', 'Spring', 'Sunny', 'Firm'],
];

const projectedJapan = [
  ['MILE', 'Tokyo', 1600, 'Turf', 'Left', 'Spring', 'Rainy', 'Heavy'],
  ['DIRT', 'Funabashi', 1600, 'Dirt', 'Left', 'Summer', 'Sunny', 'Firm'],
  ['CLASSIC', 'Longchamp', 2400, 'Turf', 'Right', 'Fall', 'Rainy', 'Soft'],
  ['LONG', 'Nakayama', 2500], ['SPRINT', 'Hanshin', 1400],
  ['MILE', 'Hanshin', 1600], ['CLASSIC', 'Tokyo', 2400], ['DIRT', 'Chukyo', 1800, 'Dirt'],
  ['CLASSIC', 'Tokyo', 2000], ['LONG', 'Nakayama', 2500], ['CLASSIC', 'Hanshin', 2400],
  ['MILE', 'Hanshin', 1600], ['LONG', 'Kyoto', 3200], ['CLASSIC', 'Tokyo', 2400],
  ['CLASSIC', 'Hanshin', 2200], ['CLASSIC', 'Kyoto', 2000], ['SPRINT', 'Niigata', 1200],
  ['MILE', 'Hanshin', 1600], ['LONG', 'Nakayama', 2500], ['CLASSIC', 'Del Mar', 2200],
  ['DIRT', 'Del Mar', 2000, 'Dirt'], ['CLASSIC', 'Tokyo', 2400], ['LONG', 'Nakayama', 3600],
  ['MILE', 'Tokyo', 1800], ['CLASSIC', 'Longchamp', 2400],
];

export function cmDistance(meters) {
  if (meters <= 1400) return 'Sprint';
  if (meters <= 1800) return 'Mile';
  if (meters <= 2400) return 'Medium';
  return 'Long';
}

const race = (number, name, track, meters, surface, turn, season, weather, condition) => ({
  number, name, track, meters, surface, distance: cmDistance(meters), turn, season, weather, condition,
  mapUrl: `https://mihonostudios.com/pt-br/champions-meeting/${number}`,
});

export const CM_EDITIONS = [
  ...globalHistory.map(([number, name, from, to, ...course]) => ({
    ...race(number, name, ...course),
    start: from + 'T22:00:00Z',
    end: to + 'T22:00:00Z',
    ...(number === 23 ? { leagueSelection: '2026-12-14T22:00:00Z', notice: CM_OFFICIAL_PISCES, noticeMirror: CM_PISCES_NOTICE } : {}),
    region: 'global',
  })),
  // The start, selection and conditions are official. The full schedule is pending.
  {
    ...race(24, 'Aries Cup', 'Kyoto', 3200, 'Turf', 'Right', 'Spring', 'Sunny', 'Firm'),
    region: 'global', courseId: '10811', courseLayout: 'Outer', timeOfDay: 'Afternoon',
    leagueSelection: '2027-01-04T22:00:00Z', start: '2027-01-07T22:00:00Z',
    estimatedEnd: '2027-01-13T21:59:00Z', scheduleComplete: false,
    notice: CM_OFFICIAL_ARIES, noticeMirror: CM_ARIES_NOTICE, estimateSource: CM_ARIES_ESTIMATE_SOURCE,
  },
  ...projectedJapan.map(([name, track, meters, surface = 'Turf', ...conditions], i) => ({
    ...race(25 + i, name, track, meters, surface, ...conditions),
    region: 'jp',
  })),
];

// Merge only announced Global editions from validated refreshed data; keep historical
// editions and JP projections as fallback rather than deleting them on partial feeds.
export function resolveCmEditions(snapshot = null) {
  const result = new Map(CM_EDITIONS.map(edition => [edition.number, edition]));
  const sources = [bundledCalendar, snapshot].filter(data=>validateRuntimeDataset('championsCalendar', data))
    .sort((a,b)=>Date.parse(a.updatedAt)-Date.parse(b.updatedAt));
  for (const data of sources) {
    for (const event of data.editions) {
      const old = result.get(event.number);
      const entry = { ...old, ...event, region:'global', distance:cmDistance(event.meters),
        mapUrl: 'https://mihonostudios.com/pt-br/champions-meeting/' + event.number };
      // A confirmed finish from a prior valid dataset must not be downgraded to an estimate.
      if (old?.end && !event.end && old.region === 'global') entry.end = old.end;
      if (entry.end) { delete entry.estimatedEnd; entry.scheduleComplete = true; }
      result.set(event.number,entry);
    }
  }
  return [...result.values()].sort((a,b)=>a.number-b.number);
}

export function cmBucket(edition, now) {
  if (edition.region === 'jp') return 'projection';
  if (now >= Date.parse(edition.end || edition.estimatedEnd)) return 'history';
  return 'upcoming';
}

export function cmStatus(edition, now) {
  const bucket = cmBucket(edition, now);
  if (bucket === 'projection') return 'Projeção pelo JP';
  if (bucket === 'history') return edition.end ? 'Encerrada' : 'Encerramento estimado';
  if (now >= Date.parse(edition.start)) return 'Em disputa';
  if (edition.leagueSelection && now >= Date.parse(edition.leagueSelection)) return 'Seleção de liga aberta';
  return 'Confirmada no Global';
}

export const CM_STYLES = [
  ['FrontRunner', 'Front Runner'],
  ['Runaway', 'Runaway'],
  ['PaceChaser', 'Pace Chaser'],
  ['LateBloomer', 'Late Surger'],
  ['EndRunner', 'End Closer'],
];

const variant = (umaId, reason) => ({ umaId, reason });
export const CM_PLANS = {
  23: {
    scenario: 'scenario_grandmasters',
    label: 'Grand Masters: Legacies Immortal',
    note: 'Referências de treino para Graded League, não requisitos. Com pouca Stamina, a Uma pode atrasar o spurt; ajuste por Recovery, estilo e corridas de teste. Open League tem limite de Career Rank.',
    course: {
      straights: [[0, 375], [875, 1200], [1690, 2000]],
      hills: [[125, 235], [325, 525], [1825, 1935]],
      marks: [[1223, 'Triple 7s: com 777 m restantes'], [1333, 'Começo de late-race na curva 3'], [1690, 'Início aproximado da reta final'], [1825, 'Começo da subida final']],
    },
    byStyle: {
      FrontRunner: {
        speed: '1450–1500', stamina: '850–900', power: '1150–1250', wit: '1000–1100',
        tips: 'Invista em posicionamento cedo para disputar a dianteira antes da curva 3. Reserve a faixa alta de Stamina para Runaway; valide em treino.',
        skills: [['Bring on the Banquet!', 'Unique da Kitasan de Ano-Novo: a janela no fim da curva 3 favorece quem já está à frente.'], ['Angling and Scheming', 'A aceleração depende de estar em 1º; trate a disputa pela ponta como parte do plano.']],
        picks: [
          variant('uma_106802', 'A Unique pode fornecer aceleração cedo se ela entrar bem posicionada na curva 3.'),
          variant('uma_102001', 'Boa rota quando consegue assumir e manter o 1º lugar na transição.'),
          variant('uma_100201', 'Alternativa com Runaway quando desbloqueado; consome mais Stamina.'),
        ],
      },
      Runaway: {
        speed: '1450–1500', stamina: '900–1000', power: '1150–1250', wit: '1050–1150',
        tips: 'Runaway é uma skill de Front Runner, não uma quinta aptidão. A disputa com outra Runaway pode consumir mais Stamina. Mantenha cerca de 600 Guts e confira o spurt em corridas de teste.',
        skills: [['Groundwork', 'Planeje três ativações na largada para tentar criar distância cedo.'], ['Swinging Maestro', 'Recovery para sustentar a fuga se os testes mostrarem falta de Stamina.']],
        picks: [
          variant('uma_100201', 'Pode obter Runaway na Career. A largada forte ajuda a conservar a ponta até a curva 3.'),
          variant('uma_106601', 'Pode obter Runaway na Career. Priorize a largada e Stamina suficiente para não perder o spurt.'),
        ],
      },
      PaceChaser: {
        speed: '1450–1500', stamina: '800–850', power: '1150–1250', wit: '1000–1100',
        tips: 'Se usar Recovery, teste quanto pode reduzir de Stamina. Na Oguri de Natal, organize a ordem das recuperações: acumular Recovery sem planejar o gatilho pode antecipar a Unique.',
        skills: [['Triple 7s', 'Pode fechar as três recuperações de Festive Miracle perto de 1223 m. Não substitui as duas ativações anteriores.'], ['Solid Strike', 'Só vale como aceleração se cumprir a condição de proximidade da liderança.']],
        picks: [
          variant('uma_100602', 'Festive Miracle com Triple 7s pode atravessar a transição para late-race.'),
          variant('uma_100301', 'Alternativa que pode combinar posicionamento de meio de corrida com aceleração condicional.'),
          variant('uma_103201', 'Opção acessível com Recovery própria; busque uma aceleração separada.'),
          variant('uma_100601', 'Opção com Medium A e finalizador de velocidade; inclua aceleração em outro slot.'),
        ],
      },
      LateBloomer: {
        speed: '1450–1500', stamina: '800–850', power: '1200–1300', wit: '1000–1100',
        tips: 'Combine velocidade de meio de corrida com uma aceleração que funcione antes da reta final. Posição é importante: muitas skills exigem estar no meio do pelotão.',
        skills: [['Moving Past, and Beyond', 'Pode acelerar cedo com posição compatível; treine para chegar na faixa exigida.'], ['No Stopping Me!', 'Opção condicional, não garantida: depende de interação com outras corredoras.']],
        picks: [
          variant('uma_105701', 'Aptidão A no estilo; pode combinar seu kit com aceleração de início de late-race.'),
          variant('uma_100601', 'Aptidão A no estilo e finalizador de velocidade; não confunda a Unique com aceleração.'),
          variant('uma_101101', 'Opção acessível com Late Surger A; escolha se vai disputar a vitória ou aplicar debuffs.'),
        ],
      },
      EndRunner: {
        speed: '1450–1500', stamina: '800–850', power: '1200–1300', wit: '1000–1100',
        tips: 'A reta final chega bem depois do início de late-race. Não dependa só de aceleração de reta final; mantenha espaço para skills de posicionamento e Recovery se faltar Stamina.',
        skills: [['No Stopping Me!', 'Pode ajudar a sair do pelotão, mas requer uma situação de bloqueio/proximidade.'], ['Let’s Pump Some Iron!', 'Herança situacional: compare a janela de posição com a forma como sua Uma corre.']],
        picks: [
          variant('uma_105701', 'End Closer A, com kit útil para avançar antes da reta final.'),
          variant('uma_100701', 'Alternativa acessível com End Closer A e bônus de crescimento em Stamina e Power.'),
        ],
      },
    },
  },
};

const gradeOrder = { S: 5, A: 4, B: 3, C: 2, D: 1 };
export function getCmRecommendations({ edition, style, umas, ownedUmas }) {
  const picks = CM_PLANS[edition.number]?.byStyle[style]?.picks ?? [];
  const byId = new Map(umas.map((uma) => [uma.id, uma]));
  const ownedIds = new Set(ownedUmas.map((item) => item.umaId));
  const knownGlobal = (uma) => uma && (uma.server === 'global' || !uma.server);
  const grades = (uma) => [uma.surfaceAptitude?.[edition.surface], uma.distanceAptitude?.[edition.distance], uma.styleAptitude?.[style === 'Runaway' ? 'FrontRunner' : style]];
  const global = picks.flatMap((pick) => {
    const uma = byId.get(pick.umaId);
    return knownGlobal(uma) ? [{ ...pick, uma, grades: grades(uma), owned: ownedIds.has(pick.umaId) }] : [];
  });
  const inventory = global.filter((pick) => pick.owned);
  // Historical comparisons are limited to documented release data, not today's inventory.
  if (!picks.length || style === 'Runaway') return { global, inventory, alternatives: [] };
  const alternatives = umas.filter((uma) => knownGlobal(uma) && ownedIds.has(uma.id) && !picks.some((pick) => pick.umaId === uma.id))
    .map((uma) => ({ umaId: uma.id, uma, grades: grades(uma), owned: true, reason: 'Compatibilidade por aptidão base; ainda não é uma indicação de meta para a pista.' }))
    .filter((pick) => pick.grades.every((grade) => gradeOrder[grade] >= 3))
    .sort((a, b) => b.grades.reduce((sum, grade) => sum + gradeOrder[grade], 0) - a.grades.reduce((sum, grade) => sum + gradeOrder[grade], 0)
      || a.uma.name.localeCompare(b.uma.name))
    .slice(0, 3);
  return { global, inventory, alternatives };
}

export function cmBuildContext(edition, style) {
  return {
    surface: edition.surface,
    distance: edition.distance,
    style: style === 'Runaway' ? 'FrontRunner' : style,
    ...(CM_PLANS[edition.number] ? { scenarioId: CM_PLANS[edition.number].scenario } : {}),
    cmRace: { requestedStyle: style, label: edition.name, track: edition.track, meters: edition.meters, surface: edition.surface, distance: edition.distance, turn: edition.turn, season: edition.season, weather: edition.weather, condition: edition.condition, projected: edition.region === 'jp' },
  };
}
