import { lookupSkillMeta } from './classify';
import { describeSkillTrigger } from './skillTriggers';

const PHASE_LABELS_PT = {
  opening: 'Largada (Early-Race)',
  early: 'Largada (Early-Race)',
  middle: 'Meio de Prova (Mid-Race)',
  mid: 'Meio de Prova (Mid-Race)',
  late: 'Reta / Curva Final (Late-Race)',
  last_spurt: 'Arrancada Final (Last Spurt)',
  final: 'Arrancada Final (Last Spurt)',
};

const DISTANCE_LABELS_PT = {
  Sprint: 'Sprint',
  Mile: 'Mile',
  Medium: 'Medium',
  Long: 'Long',
};

const STYLE_LABELS_PT = {
  FrontRunner: 'Front Runner',
  PaceChaser: 'Pace Chaser',
  LateBloomer: 'Late Surger',
  EndRunner: 'End Closer',
};

function formatNumberPt(value, decimals = 2) {
  return Number(value).toFixed(decimals).replace('.', ',');
}

// The raw game table stores passive stat points in ten-thousandths.
const PASSIVE_STAT_SCALE = 10000;

function decodeSingleEffect(eff) {
  if (!eff) return null;
  const type = Number(eff.type);
  const val = Number(eff.value);
  if (!Number.isFinite(type) || !Number.isFinite(val)) return null;

  const isDebuff = val < 0;
  const abs = Math.abs(val);
  const sign = isDebuff ? '-' : '+';

  switch (type) {
    case 1:
      return {
        label: `Speed ${sign}${abs / PASSIVE_STAT_SCALE}`,
        category: 'passiva',
        tone: 'sky',
      };
    case 2:
      return {
        label: `Stamina ${sign}${abs / PASSIVE_STAT_SCALE}`,
        category: 'passiva',
        tone: 'stamina',
      };
    case 3:
      return {
        label: `Power ${sign}${abs / PASSIVE_STAT_SCALE}`,
        category: 'passiva',
        tone: 'gold',
      };
    case 4:
      return {
        label: `Guts ${sign}${abs / PASSIVE_STAT_SCALE}`,
        category: 'passiva',
        tone: 'sakura',
      };
    case 5:
      return {
        label: `Wit ${sign}${abs / PASSIVE_STAT_SCALE}`,
        category: 'passiva',
        tone: 'turf',
      };
    case 8: {
      const meters = abs >= 1000 ? Math.round(abs / 10000) : Math.round(abs);
      return {
        label: isDebuff ? `Reduz visão dos rivais` : `Campo de visão +${Math.max(5, meters)}m`,
        category: isDebuff ? 'debuff' : 'visao',
        tone: isDebuff ? 'sakura' : 'sky',
      };
    }
    case 9: {
      const pct = abs / 100;
      return {
        label: isDebuff
          ? `Dreno de HP -${formatNumberPt(pct, 1)}%`
          : `Recuperação +${formatNumberPt(pct, 1)}% HP`,
        category: isDebuff ? 'debuff' : 'recuperacao',
        tone: isDebuff ? 'sakura' : 'turf',
      };
    }
    case 10:
      return {
        label: 'Reação de largada mais rápida',
        category: 'largada',
        tone: 'sky',
      };
    case 21: {
      const ms = abs / 10000;
      return {
        label: isDebuff
          ? `Vel. atual rival -${formatNumberPt(ms, 2)} m/s`
          : `Vel. instantânea +${formatNumberPt(ms, 2)} m/s`,
        category: isDebuff ? 'debuff' : 'velocidade',
        tone: isDebuff ? 'sakura' : 'sky',
      };
    }
    case 27: {
      const ms = abs / 10000;
      return {
        label: isDebuff
          ? `Vel. alvo rival -${formatNumberPt(ms, 2)} m/s`
          : `Velocidade +${formatNumberPt(ms, 2)} m/s`,
        category: isDebuff ? 'debuff' : 'velocidade',
        tone: isDebuff ? 'sakura' : 'sky',
      };
    }
    case 28: {
      const lane = abs / 10000;
      return {
        label: `Troca de faixa +${formatNumberPt(lane, 3)}`,
        category: 'posicao',
        tone: 'turf',
      };
    }
    case 31: {
      const acc = abs / 10000;
      return {
        label: isDebuff
          ? `Aceleração rival -${formatNumberPt(acc, 2)} m/s²`
          : `Aceleração +${formatNumberPt(acc, 2)} m/s²`,
        category: isDebuff ? 'debuff' : 'aceleracao',
        tone: isDebuff ? 'sakura' : 'gold',
      };
    }
    default:
      return null;
  }
}

function buildDurationLabel(meta, role) {
  if (role === 'Passiva (Verde)' || meta?.role === 'Passiva (Verde)') {
    return 'Corrida inteira (Passiva)';
  }
  const dur = Number(meta?.duration);
  if (Number.isFinite(dur) && dur > 0) {
    return `${formatNumberPt(dur, 1)}s base`;
  }
  if (role === 'Recuperação' || meta?.role === 'Recuperação') {
    return 'Instantânea (cura imediata)';
  }
  return 'Padrão de ativação';
}

function buildBestScenarios(role, distances, styles, isGold) {
  const scenarios = [];
  if (role === 'Recuperação') {
    scenarios.push('Grandmasters (Medium/Long)', 'URA / Unity Cup (Long)', 'Champions Meeting (Long)');
  } else if (role === 'Aceleração') {
    scenarios.push('Champions Meeting (decisiva na arrancada)', 'Grandmasters', 'Grand Live');
  } else if (role === 'Passiva (Verde)') {
    scenarios.push('Champions Meeting (pista específica)', 'Team Trials (pontuação estável)');
  } else if (role === 'Tática / Debuff') {
    scenarios.push('Champions Meeting (build debuffer)', 'Corridas Medium/Long competitivas');
  } else if (role === 'Largada / Posição') {
    scenarios.push('Team Trials (Front/Pace)', 'Grandmasters', 'Grand Live (Sprint/Mile)');
  } else {
    scenarios.push('Grandmasters', 'Grand Live', 'Team Trials');
    if (isGold) scenarios.push('Champions Meeting');
  }

  if (distances?.includes('Sprint') || distances?.includes('Mile')) {
    if (!scenarios.some((s) => s.includes('Grand Live'))) scenarios.push('Grand Live (Sprint/Mile)');
  }
  if (styles?.includes('FrontRunner') && !scenarios.some((s) => s.includes('Team Trials'))) {
    scenarios.push('Team Trials');
  }

  return Array.from(new Set(scenarios)).slice(0, 3);
}

function buildUsageAndPurpose({ role, effectsList, durationLabel, phaseLabel, distances, styles, isGold, reason }) {
  const distText =
    Array.isArray(distances) && distances.length > 0
      ? distances.map((d) => DISTANCE_LABELS_PT[d] || d).join(' / ')
      : 'todas as distâncias';
  const styleText =
    Array.isArray(styles) && styles.length > 0
      ? styles.map((s) => STYLE_LABELS_PT[s] || s).join(' / ')
      : 'qualquer estratégia';

  const effText =
    effectsList.length > 0 ? effectsList.map((e) => e.label).join(' + ') : null;

  let whatItDoes = reason || '';
  if (effText) {
    whatItDoes =
      role === 'Passiva (Verde)'
        ? `Concede ${effText} permanentemente durante toda a corrida quando as condições da skill são atendidas.`
        : role === 'Recuperação'
          ? `Restaura ${effText} de forma imediata na fase ${phaseLabel.toLowerCase()}, reduzindo o risco de faltar fôlego na reta final.`
          : `Aplica ${effText} por ${durationLabel} na fase ${phaseLabel.toLowerCase()}.`;
  } else if (!whatItDoes) {
    whatItDoes = `Atua na categoria ${role} durante ${phaseLabel.toLowerCase()}, ajudando a manter ritmo competitivo.`;
  }

  let whatItIsFor = '';
  let bestUsage = '';

  switch (role) {
    case 'Aceleração':
      whatItIsFor =
        'Encurtar o tempo até a velocidade máxima na entrada do Last Spurt — é o fator que mais decide vitórias em corridas equilibradas.';
      bestUsage = `Priorize em builds de ${distText} com ${styleText}. Combine com 1–2 skills de Velocidade no meio de prova para chegar bem posicionada na hora da ativação.`;
      break;
    case 'Recuperação':
      whatItIsFor =
        'Garantir reserva de Stamina para o Last Spurt completo, permitindo investir menos em cartas de Stamina pura.';
      bestUsage = `Essencial em ${distText} (${isGold ? '1 Gold equivale a ~150–200 de Stamina efetiva' : 'ótima como complemento barato de estamina'}). Evite depender apenas de curas que ativam tarde demais.`;
      break;
    case 'Largada / Posição':
      whatItIsFor =
        'Garantir boa largada, assumir ou defender posição no pelotão cedo e evitar ficar presa atrás de rivais.';
      bestUsage = `Excelente para ${styleText} em ${distText}, especialmente combinada com Groundwork ou skills de meio de prova para sustentar a dianteira.`;
      break;
    case 'Passiva (Verde)':
      whatItIsFor =
        'Dar bônus de atributos durante a corrida se a passiva ativar; algumas também ajudam a cumprir o gatilho de Groundwork.';
      bestUsage = `Compre quando a corrida alvo favorecer o gatilho da skill (ideal em ${distText} e Champions Meeting).`;
      break;
    case 'Tática / Debuff':
      whatItIsFor =
        'Enfraquecer a estamina ou reduzir a velocidade dos adversários no meio/fim da prova.';
      bestUsage = `Mais eficiente em corredoras dedicadas a debuff no Champions Meeting em ${distText}; evite priorizar no Team Trials se o foco for pontuação individual.`;
      break;
    default:
      whatItIsFor =
        'Aumentar a velocidade de cruzeiro ou de finalização para ganhar terreno no meio da corrida ou sustentar a ponta na reta final.';
      bestUsage = `Funciona muito bem em ${distText} para ${styleText}. ${isGold ? 'Como skill Gold, também gera excelente pontuação no Team Trials.' : 'Ótimo custo-benefício com desconto de hint.'}`;
      break;
  }

  return { whatItDoes, whatItIsFor, bestUsage };
}

/**
 * Gera ficha técnica completa no estilo Gametora em pt-BR, preservando o nome original da skill.
 */
export function buildGametoraSkillGuide(skillName, fallback = {}) {
  const meta = lookupSkillMeta(skillName) || null;
  const role = meta?.role || fallback.role || 'Velocidade';
  const isGold = Boolean(
    fallback.isGold ||
      meta?.rarity === 'gold' ||
      meta?.rarity === 'evolved' ||
      meta?.rarity === 'unique'
  );
  const distances = meta?.distances || fallback.distances || null;
  const styles = meta?.styles || fallback.styles || null;

  const rawEffects = Array.isArray(meta?.effects)
    ? meta.effects
    : Array.isArray(fallback.effects)
      ? fallback.effects
      : [];
  const effectsList = rawEffects.map(decodeSingleEffect).filter(Boolean);

  const durationLabel = buildDurationLabel(meta, role);
  const phaseKey = meta?.condition?.phase || null;
  const phaseLabel =
    role === 'Passiva (Verde)'
      ? 'Corrida Inteira (Passiva)'
      : PHASE_LABELS_PT[phaseKey] || 'Qualquer Fase';

  const { summary: documentedCondition } = describeSkillTrigger(meta?.condition, { skill: (id) => lookupSkillMeta(id)?.name });
  const conditionSummary = documentedCondition || 'Gatilho não detalhado nos metadados.';

  const costSp = Number(meta?.cost);
  const costLabel = Number.isFinite(costSp) && costSp > 0 ? `${costSp} SP` : null;

  const { whatItDoes, whatItIsFor, bestUsage } = buildUsageAndPurpose({
    role,
    effectsList,
    durationLabel,
    phaseLabel,
    distances,
    styles,
    isGold,
    reason: fallback.reason,
  });

  const bestScenarios = buildBestScenarios(role, distances, styles, isGold);

  return {
    skillName,
    role,
    isGold,
    durationLabel,
    phaseLabel,
    effectsList,
    conditionSummary,
    documentedCondition,
    costLabel,
    whatItDoes,
    whatItIsFor,
    bestUsage,
    bestScenarios,
  };
}
