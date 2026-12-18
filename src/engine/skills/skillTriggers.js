// Activation and position terms from the Global skill table.
// Reference for the operators and terms: https://gametora.com/umamusume/skill-condition-viewer
const PHASE = ['início da corrida', 'meio da corrida', 'fase final', 'Last Spurt'];
const STYLES = { 1: 'Front Runner', 2: 'Pace Chaser', 3: 'Late Surger', 4: 'End Closer' };
const DISTANCES = { 1: 'Sprint', 2: 'Mile', 3: 'Medium', 4: 'Long' };
const SURFACE = { 1: 'Turf', 2: 'Dirt' };
const GROUND = { 1: 'Firm', 2: 'Good', 3: 'Soft', 4: 'Heavy' };
const WEATHER = { 1: 'Sunny', 2: 'Cloudy', 3: 'Rainy', 4: 'Snowy' };
const SEASON = { 1: 'Spring', 2: 'Summer', 3: 'Fall', 4: 'Winter', 5: 'Sakura (início da Spring)' };
const TRACK = {
  10001: 'Sapporo', 10002: 'Hakodate', 10003: 'Niigata', 10004: 'Fukushima',
  10005: 'Nakayama', 10006: 'Tokyo', 10007: 'Chukyo', 10008: 'Kyoto',
  10009: 'Hanshin', 10010: 'Kokura', 10101: 'Ooi', 10103: 'Kawasaki',
  10104: 'Funabashi', 10105: 'Morioka',
};
const PHASE_RANDOM = {
  phase_random: 'Em um ponto sorteado no',
  phase_firsthalf_random: 'Em um ponto sorteado na primeira metade do',
  phase_laterhalf_random: 'Em um ponto sorteado na segunda metade do',
  phase_firstquarter_random: 'Em um ponto sorteado no primeiro quarto do',
  phase_corner_random: 'Em um ponto sorteado de uma curva no',
  phase_straight_random: 'Em um ponto sorteado de uma reta no',
  phase_first_half_straight_random: 'Em uma reta sorteada na primeira metade do',
  phase_latter_half_straight_random: 'Em uma reta sorteada na segunda metade do',
  phase_firsthalf: 'Na primeira metade do',
  phase_laterhalf: 'Na segunda metade do',
  phase_firstquarter: 'No primeiro quarto do',
};
const BOOL = {
  is_lastspurt: 'No Last Spurt',
  is_last_straight: 'Na reta final',
  is_last_straight_onetime: 'Ao entrar na reta final',
  last_straight_random: 'Em um ponto sorteado da reta final',
  is_finalcorner: 'Da última curva em diante',
  is_finalcorner_random: 'Em um ponto sorteado da última curva',
  is_finalcorner_laterhalf: 'Na segunda metade da última curva',
  straight_random: 'Em um ponto sorteado de uma reta',
  all_corner_random: 'Em um ponto sorteado de uma curva',
  up_slope_random: 'Em um ponto sorteado de uma subida',
  down_slope_random: 'Em um ponto sorteado de uma descida',
  up_slope_random_later_half: 'Em um ponto sorteado de uma subida na segunda metade da corrida',
  is_surrounded: 'Quando cercada por outras corredoras',
  is_overtake: 'Enquanto ultrapassa outra corredora',
  is_behind_in: 'Ao ultrapassar por fora',
  blocked_front: 'Quando bloqueada à frente',
  is_goodstart: 'Se largar bem',
  is_badstart: 'Se tiver uma largada ruim',
  is_dirtgrade: 'Em uma corrida de categoria Graded no Dirt',
  is_tight_track: 'Em uma pista com curvas apertadas',
  is_abroad: 'Em uma corrida internacional',
  is_activate_any_skill: 'Se outra skill já tiver ativado',
  is_activate_other_skill_detail: 'Se o efeito anterior desta skill tiver ativado',
  is_run_at_full_speed: 'Correndo em velocidade máxima no Last Spurt',
  run_at_full_speed_random: 'Em um ponto sorteado enquanto corre em velocidade máxima',
  running_style_equal_popularity_one: 'Se usar o mesmo estilo da favorita',
};
const COUNT = {
  activate_count_all: 'ativações de skills na corrida',
  activate_count_all_team: 'ativações de skills da equipe',
  activate_count_start: 'ativações de skills no início da corrida',
  activate_count_middle: 'ativações de skills no meio da corrida',
  activate_count_later_half: 'ativações de skills na segunda metade da corrida',
  activate_count_end_after: 'ativações de skills a partir da fase final',
  activate_count_heal: 'ativações de skills de Recovery',
  activate_count_param_skill: 'ativações de skills de atributo',
  change_order_up_middle: 'posições ganhas no meio da corrida',
  change_order_up_end_after: 'posições ganhas a partir da fase final',
  change_order_up_finalcorner_after: 'posições ganhas da última curva em diante',
  compete_fight_count: 'disputas na liderança',
  near_count: 'corredoras por perto',
  near_infront_count: 'corredoras próximas à frente',
  visiblehorse: 'corredoras visíveis à frente',
  same_skill_horse_count: 'corredoras com esta skill, contando a própria Uma',
  succession_skill_count: 'skills herdadas',
  temptation_opponent_count_infront: 'rivais apressadas à frente (Rushed)',
  temptation_opponent_count_behind: 'rivais apressadas atrás (Rushed)',
  temptation_count: 'vezes em que ficou apressada (Rushed)',
};
const TIME = {
  accumulatetime: 'desde a largada',
  blocked_side_continuetime: 'bloqueada pelo lado',
  blocked_front_continuetime: 'bloqueada à frente',
  infront_near_lane_time: 'com uma corredora próxima na frente',
  behind_near_lane_time: 'com uma corredora próxima atrás',
  overtake_target_time: 'tentando ultrapassar outra corredora',
  overtake_target_no_order_up_time: 'atrás da rival que tenta ultrapassar, sem ganhar posição',
};
const WORD = { '==': '', '!=': 'diferente de ', '<=': 'até ', '>=': 'pelo menos ', '<': 'menos de ', '>': 'mais de ' };
const relation = (value, op) => WORD[op] + value;
const place = (n) => n + 'º';
const meter = (n) => n.toLocaleString('pt-BR') + ' m';
const mrange = (n) => n.toLocaleString('pt-BR');

function translateTerm({ key, op, n }, names) {
  if (key === 'always' && op === '==' && n === 1) return 'Sem exigência de posição ou trecho';
  if (key === 'phase' && PHASE[n]) {
    if (op === '==') return 'Durante ' + (n === 2 ? 'a ' : 'o ') + PHASE[n];
    if (op === '>=') return 'A partir de: ' + PHASE[n];
    if (op === '<=') return 'Até o fim de: ' + PHASE[n];
  }
  if (op === '==' && PHASE[n] && PHASE_RANDOM[key]) {
    const part = PHASE_RANDOM[key];
    return n === 2 ? part.replace(/\b(no|do)$/, (word) => word === 'no' ? 'na' : 'da') + ' ' + PHASE[n] : part + ' ' + PHASE[n];
  }
  if (op === '==' && n === 1 && BOOL[key]) return BOOL[key];
  if (op === '==' && n === 0 && BOOL[key]) {
    const negative = { is_badstart: 'Sem largada ruim', is_finalcorner: 'Antes da última curva',
      is_abroad: 'Em uma corrida nacional', is_surrounded: 'Sem estar cercada' };
    if (negative[key]) return negative[key];
  }
  if (key === 'is_temptation' && op === '==' && (n === 0 || n === 1)) return n ? 'Enquanto estiver apressada (Rushed)' : 'Sem estar apressada (Rushed)';
  if (key === 'is_basis_distance' && op === '==' && (n === 0 || n === 1)) return n ? 'Distância múltipla de 400 m' : 'Distância que não seja múltipla de 400 m';
  if (key === 'distance_type' && DISTANCES[n] && ['==','!='].includes(op)) return (op === '==' ? 'Em ' : 'Fora de ') + DISTANCES[n];
  if (key === 'ground_type' && SURFACE[n] && op === '==') return 'Em ' + SURFACE[n];
  if (key === 'track_id' && TRACK[n] && op === '==') return 'No hipódromo de ' + TRACK[n];
  if (key === 'running_style' && STYLES[n] && op === '==') return 'Correndo como ' + STYLES[n];
  if (key === 'season' && SEASON[n] && op === '==') return 'Estação: ' + SEASON[n];
  if (key === 'weather' && WEATHER[n] && op === '==') return 'Clima: ' + WEATHER[n];
  if (key === 'ground_condition' && GROUND[n]) return 'Condição do piso: ' + relation(GROUND[n], op);
  if (key === 'rotation' && op === '==' && (n === 1 || n === 2)) return n === 1 ? 'Pista em sentido horário' : 'Pista em sentido anti-horário';
  if (key === 'slope' && op === '==' && [0,1,2].includes(n)) return ['Em trecho plano', 'Em subida', 'Em descida'][n];
  if (key === 'corner' && n === 0 && op === '==') return 'Em uma reta';
  if (key === 'corner' && n === 0 && op === '!=') return 'Em uma curva';
  if (key === 'corner' && n > 0 && op === '==') return 'Na curva ' + n;
  if (key === 'corner' && n > 0 && op === '!=') return 'Fora da curva ' + n;
  if (key === 'corner_random' && op === '==') return 'Em um ponto sorteado da curva ' + n;
  if (key === 'corner_count' && op === '==' && n === 0) return 'Em um percurso sem curvas';
  if (key === 'order') {
    if (op === '==') return 'Em ' + place(n) + ' lugar';
    if (op === '<=') return 'Em ' + place(n) + ' lugar ou melhor';
    if (op === '>=') return 'Em ' + place(n) + ' lugar ou pior';
    if (op === '<' && n > 1) return 'Em ' + place(n - 1) + ' lugar ou melhor';
    if (op === '>') return 'Em ' + place(n + 1) + ' lugar ou pior';
    return 'Posição ' + relation(place(n), op);
  }
  if (key === 'order_rate') {
    if (op === '<=') return 'Entre os ' + n + '% da frente do pelotão';
    if (op === '>=') return 'A partir do limite de ' + n + '% do pelotão, contado da frente';
    if (op === '>') return 'Atrás do limite de ' + n + '% do pelotão, contado da frente';
    if (op === '<') return 'À frente do limite de ' + n + '% do pelotão';
    return 'Posição relativa no pelotão: ' + relation(n + '% da frente', op);
  }
  const continuous = key.match(/^order_rate_(in|out)(\d+)_continue$/);
  if (continuous && op === '==' && n === 1) return continuous[1] === 'in'
    ? 'Mantendo-se entre os ' + continuous[2] + '% da frente'
    : 'Mantendo-se fora dos ' + continuous[2] + '% da frente';
  if (key === 'change_order_onetime' && n === 0) {
    if (op === '<') return 'Ao ganhar uma posição';
    if (op === '>') return 'Ao perder uma posição';
  }
  if (key === 'post_number') return (op === '==' ? 'Bloco de largada ' : 'Bloco de largada: ') + relation(n, op);
  if (key === 'random_lot' && op === '==') return 'Sorteio de ' + n + '% na corrida';
  if (key === 'random_lot_shared' && op === '==') return 'Sorteio compartilhado de ' + n + '%';
  if (key === 'distance_rate_after_random' && op === '==') return n === 0 ? 'Em um ponto sorteado da prova' : 'Em um ponto sorteado após ' + n + '% da prova';
  if (key === 'distance_rate') return op === '>=' ? 'A partir de ' + n + '% da prova' : 'Progresso da corrida: ' + relation(n + '%', op);
  if (key === 'remain_distance') return op === '<=' ? 'Nos últimos ' + meter(n) : 'Distância restante: ' + relation(meter(n), op);
  if (key === 'course_distance') return 'Distância total: ' + relation(meter(n), op);
  if (key === 'hp_per') return 'HP restante: ' + relation(n + '%', op);
  if (key === 'lastspurt' && op === '==' && n === 2) return 'Em Last Spurt máximo';
  if (key === 'straight_front_type' && op === '==' && n === 2) return 'Na reta oposta à chegada';
  if (key === 'bashin_diff_behind' || key === 'bashin_diff_infront') {
    return 'Com uma corredora a ' + relation(n + (n === 1 ? ' corpo' : ' corpos'), op)
      + (key.endsWith('behind') ? ' atrás' : ' à frente');
  }
  if (key === 'distance_diff_top' || key === 'distance_diff_top_float') {
    return 'Distância até a líder: ' + relation(meter(key.endsWith('_float') ? n / 10 : n), op);
  }
  if (key === 'distance_diff_rate') return 'Distância até a líder: ' + relation(n + '% do vão entre a líder e a última', op);
  if (key === 'lane_type' && op === '==' && n === 0) return 'Perto da grade interna';
  if (key === 'is_move_lane' && op === '==' && [1,2].includes(n)) return 'Enquanto muda de faixa';
  if (key === 'is_activate_heal_skill' && op === '==' && n === 1) return 'Se uma skill de Recovery já tiver ativado';
  if (key === 'grade' && op === '==' && n === 100) return 'Em uma corrida G1';
  if (key === 'time' && op === '==' && n === 4) return 'Em uma corrida noturna';
  if (key === 'fan_count') return 'Fãs: ' + relation(mrange(n), op);
  if (key === 'is_dirtgrade' && op === '!=' && n === 1) return 'Fora de corrida Graded no Dirt';
  const mood = [null,'Awful','Bad','Normal','Good','Great'][n];
  if (key === 'motivation' && mood) return 'Mood: ' + (op === '>=' ? mood + ' ou melhor' : op === '<=' ? mood + ' ou pior' : relation(mood, op));
  if (op === '==' && ['is_used_skill_id','is_used_skill_id_with_detail_one','is_exist_skill_id'].includes(key)) {
    const skill = names?.skill?.(n) || 'skill #' + n;
    return (key === 'is_exist_skill_id' ? 'Se tiver ' : 'Se já tiver ativado ') + skill
      + (key === 'is_used_skill_id_with_detail_one' ? ' (efeito principal)' : '');
  }
  if (TIME[key]) return relation(n + ' s', op) + ' ' + TIME[key];
  if (COUNT[key]) return relation(n, op) + ' ' + COUNT[key];
  if (key === 'popularity') return 'Popularidade: ' + relation(place(n), op);
  if (key === 'running_style_count_same') return relation(n, op) + ' corredoras do mesmo estilo (incluindo a própria Uma)';
  if (key === 'running_style_count_same_rate') return relation(n + '%', op) + ' do pelotão com o mesmo estilo';
  const styleCounts = { nige: 'Front Runner', senko: 'Pace Chaser', sashi: 'Late Surger', oikomi: 'End Closer' };
  const styleCount = key.match(/^running_style_count_(nige|senko|sashi|oikomi)_otherself$/);
  if (styleCount) return relation(n, op) + ' rivais usando ' + styleCounts[styleCount[1]];
  const rushed = key.match(/^running_style_temptation_opponent_count_(nige|senko|sashi|oikomi)$/);
  if (rushed) return relation(n, op) + ' rivais apressadas (Rushed) no estilo ' + styleCounts[rushed[1]];
  const stat = { base_speed: 'Speed', base_stamina: 'Stamina', base_power: 'Power', base_guts: 'Guts', base_wiz: 'Wit' }[key];
  if (stat) return stat + ' base: ' + relation(n, op);
  return null;
}

const bounded = {
  order: (lo, hi) => 'Entre o ' + place(lo) + ' e o ' + place(hi) + ' lugar',
  order_rate: (lo, hi) => 'Entre ' + lo + '% e ' + hi + '% do pelotão, contando da frente',
  distance_rate: (lo, hi) => 'Entre ' + lo + '% e ' + hi + '% da prova',
  remain_distance: (lo, hi) => 'Entre ' + mrange(lo) + ' e ' + meter(hi) + ' para a chegada',
};

function readAlternatives(raw) {
  if (!raw) return [];
  return String(raw).trim().split(/[@|]+/).map((rawBranch) => rawBranch.split(/&+/).map((term) => {
    const text = term.trim();
    const m = /^([a-z][a-z_0-9]*)\s*(==|!=|>=|<=|>|<)\s*(-?\d+(?:\.\d+)?)$/i.exec(text);
    return m ? { key: m[1], op: m[2], n: Number(m[3]), text } : { text };
  }).filter(({ text }) => text)).filter((branch) => branch.length);
}

function describeTerms(terms, unknown, names) {
  const used = new Set();
  const result = [];
  for (const [i, term] of terms.entries()) {
    if (used.has(i)) continue;
    if (bounded[term.key] && ['>=','<='].includes(term.op)) {
      const otherOp = term.op === '>=' ? '<=' : '>=';
      const j = terms.findIndex((item, k) => !used.has(k) && item.key === term.key && item.op === otherOp);
      if (j >= 0) {
        const lo = term.op === '>=' ? term.n : terms[j].n;
        const hi = term.op === '<=' ? term.n : terms[j].n;
        used.add(j);
        result.push(bounded[term.key](lo, hi));
        continue;
      }
    }
    const phrase = translateTerm(term, names);
    if (!phrase) unknown.add(term.key || term.text);
    result.push(phrase || 'Regra técnica: ' + term.text);
  }
  return [...new Set(result)].join(' · ');
}

function describeExpression(text, unknown, names) {
  const options = readAlternatives(text).map((branch) => describeTerms(branch, unknown, names));
  return options.length > 1 ? options.map((value) => '(' + value + ')').join(' OU ') : options[0] ?? '';
}

export function describeSkillTrigger(metadata, names) {
  const raw = metadata?.raw;
  const groups = metadata?.groups?.length
    ? metadata.groups
    : typeof raw === 'string' && raw.trim()
      ? raw.trim().split(/\s+@\s+/).map((condition) => ({ condition }))
      : [];
  const unknown = new Set();
  const descriptions = groups.map(({ precondition, condition }) => {
    const prerequisite = describeExpression(precondition, unknown, names);
    const trigger = describeExpression(condition, unknown, names);
    if (prerequisite && trigger) return 'Antes de ativar: ' + prerequisite + '; gatilho: ' + trigger;
    if (prerequisite) return 'Antes de ativar: ' + prerequisite;
    return trigger;
  }).filter(Boolean);
  const distinct = [...new Set(descriptions)];
  const summary = distinct.length > 1
    ? distinct.map((text) => '(' + text + ')').join(' OU ')
    : distinct[0] || null;
  return { summary, unmappedTerms: [...unknown] };
}
