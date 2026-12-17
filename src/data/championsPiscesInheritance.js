// Editorial picks for CM23 only. The green skill IDs refer to inherited versions.
export const PISCES_INHERITANCE_SOURCE = 'https://mihonostudios.com/champions-meeting/23';
const parent = (umaId, skillId, note) => ({ umaId, skillId, note });
const sky = parent('uma_102001', '900201', 'Aceleração na curva 3 se estiver em 1º quando começar late-race.');
const kitasan = parent('uma_106802', '910681', 'Velocidade que ajuda na transição, se estiver entre as três primeiras na janela.');
const bourbon = parent('uma_102602', '910261', 'Velocidade de meio de corrida e Recovery condicional. Ajuda a preparar a posição para a curva 3.');
const dober = parent('uma_105901', '900591', 'Rota de aceleração na curva 3 em 5º–6º; não ativa se ficou Rushed.');
const ryan = parent('uma_102701', '900271', 'Aceleração alternativa na curva 3, mas exige 6º. Não conte com ela como única saída.');
const spe = parent('uma_100101', '900011', 'Opção condicional: precisa ganhar posição na janela; não substitui toda a sua aceleração de pista.');
const opera = parent('uma_101502', '910151', 'Finalizador de velocidade. Use como apoio, não como aceleração para abrir late-race.');
const tachyon = parent('uma_103201', '900321', 'Recovery de reserva para Festive Miracle. Confirme nos testes qual é a terceira ativação; não some recoveries sem checar a ordem.');

const frontWhite = ['Groundwork', 'Right-Handed ○', 'Spring Runner ○', 'Firm Conditions ○'];
const middleWhite = ['Medium Corners ○', 'Medium Straightaways ○', 'Nimble Navigator', 'Head-On'];
const backWhite = ['Medium Corners ○', 'Medium Straightaways ○', 'Nimble Navigator', 'Take the Chance'];
const withoutLead = 'Power → Wit; use Stamina se faltar fôlego nos testes.';

const byStyle = {
  FrontRunner: { parents: [sky, kitasan], blue: 'Power → Wit; use Stamina se não sustentar o spurt.', white: frontWhite },
  Runaway: { parents: [sky, kitasan], blue: 'Stamina primeiro; depois Power e Wit. Teste com outra Runaway na pista.', white: frontWhite },
  PaceChaser: { parents: [kitasan, spe], blue: withoutLead, white: middleWhite },
  LateBloomer: { parents: [dober, ryan], blue: withoutLead, white: backWhite },
  EndRunner: { parents: [dober, ryan], blue: withoutLead, white: backWhite },
};

const byUma = {
  FrontRunner: {
    uma_106802: { parents: [sky, bourbon], note: 'A Kitasan já tem Bring on the Banquet! como Unique própria; não precisa procurar outra variante dela como Parent.' },
    uma_102001: { parents: [kitasan, bourbon], note: 'A Seiun já tem Angling and Scheming. Use os dois slots para ajudá-la a chegar na frente.' },
    uma_100201: { blue: 'Power e Wit se correr na frente normalmente. Se desbloquear Runaway, use o plano de Stamina do estilo Runaway.' },
  },
  Runaway: {
    uma_106601: { parents: [sky, bourbon], note: 'Primeiro garanta fôlego para sustentar a ponta. Aceleração por posição não compensa se ela perder o spurt.' },
  },
  PaceChaser: {
    uma_100602: {
      parents: [tachyon, opera],
      blue: 'Power → Wit se a ordem das Recoveries estiver estável. Use Stamina se faltar fôlego ou se o plano de Recovery falhar nos testes.',
      white: ['Triple 7s', 'Hydrate', 'Corner Recovery ○', 'Medium Corners ○'],
      note: 'Mantenha Triple 7s como terceira Recovery no plano principal; U=ma2 é reserva e não é obrigatório.',
    },
    uma_100301: { note: 'Se a Teio não chegar entre as primeiras, teste outra rota em vez de contar com Bring on the Banquet! em toda corrida.' },
    uma_103201: { blue: 'Power → Wit se a Recovery própria sustentar a corrida; se não, acrescente Stamina.' },
    uma_100601: { note: 'Triumphant Pulse já é o finalizador da Oguri. Não o trate como aceleração da curva 3.' },
  },
  LateBloomer: {
    uma_105701: { note: 'A Unique do C.B. ajuda a ganhar posição. Mantenha uma aceleração de curva compatível e não dependa só da reta final.' },
    uma_100601: { blue: 'Stamina se faltar fôlego sem Gourmand; depois Power e Wit.' },
    uma_101101: { note: 'Aqui a Grass treina para vencer. Se for a terceira vaga de apoio, use o plano de debuff separado.' },
  },
  EndRunner: {
    uma_105701: { note: 'Se você costuma entrar na curva 3 mais atrás que 6º, prepare também aceleração alternativa.' },
    uma_100701: { blue: 'Power e Wit; use Speed nos Sparks se o deck não levar ao alvo. Cubra Stamina se a Recovery falhar.' },
  },
};

const debuffs = {
  uma_106001: {
    parents: [],
    blue: 'Wit primeiro. Depois, Speed e a Stamina necessária para ficar no alcance dos debuffs.',
    white: ['Murmur', 'Sharp Gaze', 'Subdued Front Runners', 'Subdued Pace Chasers'],
    note: 'Mystifying Murmur e All-Seeing Eyes vêm do Awakening. Murmur e Sharp Gaze servem como desconto ou alternativa; não são uma segunda cópia das Golds.',
  },
  uma_101101: {
    parents: [],
    blue: 'Wit primeiro; depois Speed e Stamina suficientes para não descolar cedo.',
    white: ['Hesitant Front Runners', 'Hesitant Pace Chasers', 'Hesitant Late Surgers', 'Hesitant End Closers'],
    note: 'Dominator vem do Awakening. Escolha os Sparks brancos conforme o estilo adversário, em vez de trocar afinidade por uma Unique qualquer.',
  },
};

// Eighteen blue stars across the full lineage: six relatives, up to three stars each.
export const PISCES_BLUE_STAR_TARGET = 18;
const mix = (first, second) => [[first, 12], [second, 6]];
const lighter = mix('Power', 'Wit');
const safer = mix('Power', 'Stamina');
const staminaFirst = mix('Stamina', 'Power');
const defaultBlueStars = {
  FrontRunner: { target: lighter, alternate: safer, when: 'Se faltar fôlego no fim.' },
  Runaway: { target: staminaFirst, alternate: [['Stamina', PISCES_BLUE_STAR_TARGET]], when: 'Se ainda perder o spurt disputando a ponta com outra Runaway.' },
  PaceChaser: { target: safer, alternate: lighter, when: 'Se a build já sustentar o spurt com margem.' },
  LateBloomer: { target: safer, alternate: lighter, when: 'Se a Stamina estiver resolvida no deck e faltar consistência no meio.' },
  EndRunner: { target: safer, alternate: lighter, when: 'Se a Stamina estiver resolvida no deck e faltar consistência no meio.' },
};
const byUmaBlueStars = {
  FrontRunner: {
    uma_106802: defaultBlueStars.FrontRunner,
    uma_102001: { target: [['Power', 6], ['Wit', 6], ['Stamina', 6]], alternate: lighter, when: 'Se já tiver fôlego e quiser reforçar o Power.' },
    uma_100201: defaultBlueStars.FrontRunner,
  },
  PaceChaser: {
    uma_100602: { target: lighter, alternate: safer, when: 'Se as três Recoveries planejadas ainda não deixarem margem no fim.' },
    uma_100301: { target: [['Power', 6], ['Wit', 6], ['Stamina', 6]], alternate: lighter, when: 'Se já tiver fôlego e precisar de mais Power.' },
    uma_103201: { target: safer, alternate: mix('Power', 'Speed'), when: 'Se a Recovery própria já sustentar o spurt e ainda faltar Speed.' },
    uma_100601: { target: lighter, alternate: safer, when: 'Se Gourmand não deixar margem de fôlego nos testes.' },
  },
  LateBloomer: {
    uma_100601: { target: safer, alternate: staminaFirst, when: 'Se estiver faltando Stamina sem o Gourmand de Pace Chaser.' },
    uma_101101: { target: safer, alternate: lighter, when: 'Se o deck já cobrir Stamina e faltar Wit.' },
  },
  EndRunner: {
    uma_100701: { target: lighter, alternate: mix('Power', 'Speed'), when: 'Se Stamina já estiver coberta e o deck não chegar ao alvo de Speed.' },
  },
};
const debuffBlueStars = {
  uma_106001: { target: mix('Wit', 'Stamina'), alternate: mix('Wit', 'Speed'), when: 'Se tiver fôlego, mas ficar longe demais das adversárias para aplicar os debuffs.' },
  uma_101101: { target: mix('Wit', 'Speed'), alternate: mix('Wit', 'Stamina'), when: 'Se perder contato cedo por falta de Stamina.' },
};

const sameCharacter = (a, b) => a?.slice(0, -2) === b?.slice(0, -2);

export function getPiscesInheritance(style, umaId) {
  const plan = style === 'debuff' ? debuffs[umaId]
    : byStyle[style] && { ...byStyle[style], ...byUma[style]?.[umaId] };
  if (!plan) return null;
  return {
    ...plan,
    blueStars: style === 'debuff' ? debuffBlueStars[umaId] : byUmaBlueStars[style]?.[umaId] || defaultBlueStars[style],
    parents: plan.parents.filter(({ umaId: parentId }) => !sameCharacter(umaId, parentId)),
    pink: style === 'debuff'
      ? 'Chegue a Medium A e Late Surger A. Medium S é bônus, não prioridade sobre bons hints e afinidade.'
      : 'Garanta Medium A e a aptidão do estilo antes de largar. Depois, repita Spark Medium na linhagem para tentar Medium S nas Inspirações.',
  };
}
