import snapshot from '../../data/team_trials_parent_usage.json';
import { DISTANCE_LABELS, STYLE_LABELS, TEAM_TRIALS_ULTIMATE_CATALOG } from '../../data/skillTables';

const DIVISION_INDEX = { Sprint: 1, Mile: 2, Medium: 3, Long: 4 };
const STYLE_INDEX = { FrontRunner: 1, PaceChaser: 2, LateBloomer: 3, EndRunner: 4 };
const MIN_CONTEXT_SAMPLE = 20;
const SUMMER_GOLD_SHIP = 'uma_100702';
const EDITORIAL_URL = 'https://uma.guide/guides/team-trials';

export function resolveTeamTrialsParentMeta({ uma, surface, distance, style }, source = snapshot) {
  const division = surface === 'Dirt' ? (distance === 'Mile' ? 5 : null)
    : surface === 'Turf' ? DIVISION_INDEX[distance] : null;
  const runningStyle = STYLE_INDEX[style];
  const trainee = String(uma?.rawId || uma?.id || '').replace(/^uma_/, '');
  const divisionLabel = division === 5 ? 'Dirt (Mile)' : `Turf · ${DISTANCE_LABELS[distance] || distance}`;
  const styleLabel = STYLE_LABELS[style] || style;
  const labels = {
    trainee: `${uma?.name || 'Uma'}${uma?.title ? ' [' + uma.title + ']' : ''} · ${divisionLabel} · ${styleLabel}`,
    style: `${divisionLabel} · ${styleLabel}`,
    division: `${divisionLabel} · todos os estilos`,
    editorial: `${surface} · ${DISTANCE_LABELS[distance] || distance} · ${styleLabel}`,
  };
  const selections = division != null ? [
    ['trainee', runningStyle ? `${division}|${runningStyle}|${trainee}` : null],
    ['style', runningStyle ? `${division}|${runningStyle}` : null],
    ['division', String(division)],
  ] : [];
  const match = selections.find(([, key]) => key && (source.groups?.[key]?.knownBuilds || 0) >= MIN_CONTEXT_SAMPLE);
  const [scope, key] = match || ['editorial', null];
  const group = key ? source.groups[key] : null;
  const entries = new Map();
  for (const [id, count, inheritedSkillCount] of group?.parents || []) {
    entries.set(id, {
      count,
      sampleSize: group.knownBuilds,
      percent: Math.round(1000 * count / group.knownBuilds) / 10,
      inheritedSkillCount,
      inheritedSkillName: source.inheritedNames?.[id] || null,
    });
  }
  const note = scope === 'editorial'
    ? 'Sem amostra suficiente para este contexto; sugestões editoriais, sem frequência estimada.'
    : scope === 'trainee'
      ? 'Amostra da mesma versão da Uma, divisão e estratégia.'
      : scope === 'style'
        ? 'A versão escolhida não tem amostra suficiente; referência da mesma divisão e estratégia.'
        : 'A estratégia/versão escolhida não tem amostra suficiente; referência da divisão em todos os estilos.';
  return {
    entries,
    inheritedNames: source.inheritedNames || {},
    metadata: {
      source: source.source || 'Data: umas.gg',
      sourceUrl: source.sourceUrl,
      editorialSourceUrl: EDITORIAL_URL,
      term: source.term,
      capturedAt: source.capturedAt,
      teams: source.teams,
      scope,
      scopeLabel: labels[scope],
      knownBuilds: group?.knownBuilds || 0,
      builds: group?.builds || 0,
      sampleNote: `${note} Uso = presença como pai direto em builds com ambos os pais identificados (não inclui avós, não é taxa de vitória). Compra da Unique herdada é uma observação separada, não ativação. Com uma amostra ampla o ranking pondera a disponibilidade de Parents próprios para respeitar o limite de um empréstimo.`,
      borrowWarning: null,
    },
  };
}

export function rankTeamTrialsParentEntries(context, { surface, distance, style }) {
  const catalog = new Map(TEAM_TRIALS_ULTIMATE_CATALOG.map((entry) => [entry.umaId, entry]));
  // Team Trials scoring rewards consistent activations, especially this unique. Source is editorial.
  catalog.set(SUMMER_GOLD_SHIP, {
    umaId: SUMMER_GOLD_SHIP,
    styles: Object.keys(STYLE_INDEX),
    distances: Object.keys(DIVISION_INDEX),
    surfaces: ['Turf', 'Dirt'],
    priority: 'Essencial',
    role: 'Ativação de Gold Skills',
    baseWeight: 115,
    reason: '564 Escapades pode ativar uma Gold Skill que ainda não tenha disparado na segunda metade da corrida. É uma referência editorial para pontuação do Team Trials (uma.guide); não é garantia de ativação.',
  });
  const editorialFit = (entry) => entry && entry.surfaces.includes(surface)
    && entry.distances.includes(distance) && entry.styles.includes(style);
  const observed = [...context.entries.entries()];
  const sample = context.metadata.knownBuilds;
  const minCount = Math.max(3, Math.ceil(sample * 0.05));
  const candidateIds = new Set([
    ...observed.filter(([, stats]) => stats.count >= minCount).map(([id]) => id),
    ...[...catalog.values()].filter(editorialFit).map((entry) => entry.umaId),
  ]);
  return [...candidateIds].map((id) => {
    const entry = catalog.get(id);
    const usage = context.entries.get(id) || null;
    const fits = Boolean(editorialFit(entry));
    const measured = usage && usage.count >= minCount;
    const purchased = usage?.inheritedSkillCount;
    const observedSkill = measured && purchased != null && purchased >= Math.max(3, Math.ceil(usage.count * 0.25))
      && (context.metadata.scope !== 'division' || fits);
    const recommendInherited = Boolean(observedSkill || (fits && (!usage || purchased == null))
      || (id === SUMMER_GOLD_SHIP && fits));
    const evidence = usage
      ? `Pai direto em ${usage.count}/${usage.sampleSize} builds (${usage.percent.toLocaleString('pt-BR')}%).`
      : 'Referência editorial, sem uso confirmado na amostra deste contexto.';
    const acquired = usage && purchased != null && usage.inheritedSkillName
      ? ` ${purchased}/${usage.count} dessas builds compraram ${usage.inheritedSkillName} herdada.`
      : '';
    const reason = id === SUMMER_GOLD_SHIP || (!usage && fits) ? `${evidence}${acquired} ${entry.reason}`
      : `${evidence}${acquired} A escolha pode depender de Sparks e afinidade; presença não garante valor ou ativação da Unique.`;
    return {
      umaId: id,
      observedUsage: usage,
      inheritedSkillName: context.inheritedNames[id] || null,
      recommendInherited,
      recommendationSource: measured ? 'observed' : 'editorial',
      priority: id === SUMMER_GOLD_SHIP && fits ? 'Essencial' : observedSkill ? 'Alta' : measured ? 'Complementar' : entry?.priority || 'Complementar',
      role: id === SUMMER_GOLD_SHIP && fits ? entry.role : observedSkill ? 'Unique herdada · compra observada' : measured ? 'Linhagem · uso observado' : entry?.role || 'Linhagem',
      reason,
      // Bounded score for combining lineage features, independent from probability.
      metaScore: measured ? 72 + usage.percent * 0.9 : entry?.baseWeight || 0,
      editorialWeight: fits ? entry.baseWeight : 0,
    };
  }).sort((a,b) => Number(b.recommendationSource === 'observed') - Number(a.recommendationSource === 'observed')
    || (b.observedUsage?.count || 0) - (a.observedUsage?.count || 0)
    || (b.observedUsage?.inheritedSkillCount || 0) - (a.observedUsage?.inheritedSkillCount || 0)
    || b.editorialWeight - a.editorialWeight || a.umaId.localeCompare(b.umaId));
}
