export const DECK_DISTANCES = ['Sprint', 'Mile', 'Medium', 'Long'];
export const DECK_TYPES = ['Speed', 'Stamina', 'Power', 'Guts', 'Wit', 'Link'];

// Exemplos editoriais de seis vagas; não são o ranking nem a saída do motor.
export const DECK_RECIPES = [
  {
    id: 'scenario_ura', name: 'URA Finale', link: null,
    counts: [[3, 0, 1, 0, 2, 0], [3, 0, 1, 0, 2, 0], [3, 1, 0, 0, 2, 0], [3, 2, 0, 0, 1, 0]],
    note: 'Use uma base simples de treinos e dê mais peso aos objetivos da Uma. Não coloque uma carta Link só por ela ter a etiqueta; empreste a carta que mais melhora seu plano.',
  },
  {
    id: 'scenario_unity_cup', name: 'Unity Cup', link: 'Riko ou outro apoio',
    counts: [[3, 0, 0, 0, 2, 1], [3, 0, 0, 0, 2, 1], [2, 1, 0, 0, 2, 1], [2, 2, 0, 0, 1, 1]],
    note: 'Observe os grupos de suporte e as oportunidades de Unity Training. Se não usar um apoio de cenário, substitua por Power em curta distância ou Stamina em Long, conforme a lacuna.',
  },
  {
    id: 'scenario_mnt', name: 'Trackblazer', link: null,
    counts: [[2, 0, 0, 2, 2, 0], [2, 0, 1, 1, 2, 0], [2, 1, 0, 1, 2, 0], [2, 2, 0, 0, 2, 0]],
    note: 'Se a rota tem muitas corridas, compare o Race Bonus somado no nível real das cartas sem abandonar os treinos que vão sustentar a build. Fan Bonus ajuda nos fãs: não substitui Race Bonus.',
  },
  {
    id: 'scenario_grand_live', name: 'Grand Live', link: 'Light Hello',
    counts: [[3, 0, 0, 0, 2, 1], [3, 0, 0, 0, 2, 1], [2, 1, 0, 0, 2, 1], [2, 2, 0, 0, 1, 1]],
    note: 'Light Hello pode facilitar a gestão de energia e Performance, mas não é requisito para aprender músicas. Sem ela, use um suporte que fortaleça treinos de amizade úteis à distância.',
  },
  {
    id: 'scenario_grandmasters', name: 'Grandmasters', link: 'Ancestors & Guides',
    counts: [[2, 0, 0, 1, 2, 1], [2, 0, 1, 0, 2, 1], [2, 1, 0, 0, 2, 1], [2, 2, 0, 0, 1, 1]],
    note: 'Ancestors & Guides ajuda a direcionar fragmentos e encaixar saídas. Se não puder usar a carta de Grupo, mantenha cinco cartas de treino úteis e use a vaga restante para a maior lacuna.',
  },
];

export const DISTANCE_DECK_TIPS = {
  Sprint: 'Mantenha Speed e aceleração. Se Power ficar para trás, compare uma carta de Power ou Guts com uma terceira Speed antes de comprometer o estilo da Uma.',
  Mile: 'Busque Speed, Power e consistência. Se as metas da carreira também tiverem Medium, considere uma vaga de Stamina ou uma Recovery que funcione naquela prova.',
  Medium: 'Equilibre os treinos de Speed e Stamina. Uma carta de Stamina pode bastar em alguns planos; confira a pista, os Sparks e a Recovery que você consegue comprar.',
  Long: 'Comece com mais espaço para Stamina e procure Recovery que ative no estilo escolhido. Não existe um alvo universal: pista, estratégia, atributos e skills mudam o esforço da corrida.',
};

export const CARD_STATS = [
  ['Friendship Bonus', 'Aumenta o ganho no treino de amizade quando o efeito se aplica. Brilha depois de construir vínculo e de a carta aparecer no treino certo.'],
  ['Specialty Priority', 'Aumenta a tendência de aparecer no treino da própria especialidade. Não garante arco-íris em todo turno.'],
  ['Training Effectiveness', 'Aumenta ganhos de treino com aquela carta presente mesmo fora da especialidade. É útil em decks que alternam instalações.'],
  ['Initial Friendship Gauge', 'Dá um adiantamento no vínculo inicial. Ajuda a chegar antes ao ponto em que os suportes podem fazer treinos de amizade.'],
  ['Race Bonus', 'Aumenta recompensas de atributos e SP de corridas. Pesa mais numa rota com muitas provas, como Trackblazer. É diferente de Fan Bonus.'],
  ['Hints e eventos', 'Veja quais skills são Hints de treino e quais dependem de eventos da carta. Um evento que dá certa skill ao ocorrer não garante que a cadeia aconteça inteira.'],
  ['Unique Effect', 'Abra o efeito único e leia suas condições. Algumas cartas só entregam parte do bônus com vínculo, requisito de deck ou outra condição.'],
  ['Nível e Uncap', 'LB abre espaço para subir nível; a carta só entrega os efeitos já liberados no nível real. Compare a sua SR evoluída com a SSR 0LB, não as duas em MLB.'],
];

export const DECK_EXAMPLES = [
  {
    title: 'Mile: só falta a carta da referência',
    text: 'Você já tem Agnes Tachyon no inventário e a referência pede K.S.Miracle, que falta. Se a escolha fizer sentido para a corrida, mantenha Agnes no nível e LB que você possui e teste K.S.Miracle como empréstimo. Se houver duas ausências, use a vaga de convidado para a mais difícil de substituir e cubra a outra com uma carta sua que cumpra a mesma função.',
  },
  {
    title: 'Long: o deck corre rápido, mas perde fôlego',
    text: 'Se 3 Speed + 1 Stamina + 2 Wit não sustenta a prova, teste 2 Speed + 2 Stamina + 2 Wit no mesmo cenário. Compare ganhos, fontes de Recovery que ativam no estilo e alterações de Sparks. Mude só uma escolha por vez para descobrir o motivo da melhora.',
  },
  {
    title: 'Trackblazer: duas cartas disputam a vaga',
    text: 'Entre uma SR 4LB com Race Bonus ativo e uma SSR 0LB cuja principal vantagem ainda não está liberada, compare os números no seu nível e quantas corridas você pretende fazer. Se a rota for cheia, a SR pode render mais; em uma rota de treinos ou se a SSR traz a skill que falta, o resultado pode mudar.',
  },
];
