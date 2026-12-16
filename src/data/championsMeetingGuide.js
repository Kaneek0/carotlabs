import { PLAY_IMAGES } from './gameGuideImages.js';

export const CM_TITLE = 'Champions Meeting: guia para Umamusume Global';
export const CM_INTRO = 'Monte um trio de Veteran Umamusume para uma pista específica. Em Champions Meeting, o objetivo é que uma das suas Umas vença a corrida; não é uma soma de pontos como no Team Trials.';
export const CM_SECTIONS = [
  {
    title: '1. Escolha a liga antes de treinar',
    entries: [
      ['Open League', 'Tem limite de Career Rank por Uma. Use o limite mostrado na edição Global antes de finalizar uma carreira; uma build forte que ultrapassa o teto não pode entrar. O limite mudou entre edições.'],
      ['Graded League', 'Não tem o teto de Career Rank da Open League. Prefira se você consegue preparar um trio competitivo sem precisar limitar a nota. Confira a janela de seleção: depois de travar a escolha, não conte com trocar de liga.'],
    ],
  },
  {
    title: '2. Entenda as rodadas',
    entries: [
      ['Round 1', 'É a classificatória inicial. O desempenho nas entradas de corrida define seu grupo da Round 2. Uma vitória conta quando uma das suas três Umas termina em primeiro.'],
      ['Round 2', 'Você corre no grupo alcançado e tenta garantir lugar na Final Round. Confira na tela do evento quantas vitórias qualificam para cada final, as tentativas restantes e o prazo.'],
      ['Final Round', 'Confira a equipe inscrita e se atente às janelas separadas de registro, pareamento e corrida. Não deixe para revisar o trio depois que o registro encerrar.'],
    ],
  },
  {
    title: '3. Leia a pista e monte o trio',
    entries: [
      ['Copie as condições da edição', 'Anote hipódromo, distância, Turf ou Dirt, direção, estação e condição da pista. Duas provas com a mesma distância podem ter a reta final em pontos diferentes e favorecer skills diferentes.'],
      ['Escolha duas Umas com chance real de vencer', 'Priorize aptidão na pista e na distância, estratégia que a Uma executa bem e uma aceleração que ajude no começo da fase final. Uma segunda candidata reduz a dependência de uma largada ou de uma ativação perfeita.'],
      ['Defina a terceira vaga pelo que falta', 'Comece com uma terceira candidata a vencer se não tem certeza. Teste uma especialista em debuffs só se os efeitos realmente ativam na prova e suas outras duas Umas conseguem aproveitar a vantagem.'],
    ],
  },
  {
    title: '4. Planeje atributos e skills',
    entries: [
      ['Stamina antes de perseguir nota', 'A Stamina necessária depende do percurso e do estilo. Se a Uma perde força cedo, teste mais Stamina ou uma Recovery que ative no momento certo antes de acumular Speed.'],
      ['Aceleração no momento certo', 'Leia a condição completa, inclusive posição, estilo e trecho de pista. Uma Gold Skill que ativa tarde ou quase nunca pode render menos que uma opção mais barata e consistente.'],
      ['Proteja o plano de treino', 'Use o deck para cobrir o que falta à Uma. Antes de pegar uma carta emprestada, compare o nível real das suas cartas, os Sparks e como você vai conseguir as skills essenciais.'],
    ],
  },
  {
    title: '5. Exemplo e checklist de inscrição',
    entries: [
      ['Exemplo didático: Medium · Turf · Pace Chaser', 'No Simulador, escolha uma Uma com boas aptidões para esse foco. Compare um deck com mais Stamina e outro com mais Wit, mantendo as outras escolhas. Veja qual sustenta o plano de skills sem deixar a Stamina apertada. Isso é um exercício, não a configuração da edição atual.'],
      ['Antes de fechar a equipe', 'Confirme a liga e o limite de Career Rank, confira as três Veteranas, valide a aptidão e as condições das skills, faça corridas de teste quando possível e confira o horário de encerramento do registro no jogo.'],
    ],
  },
];
export const CM_IMAGES = PLAY_IMAGES.filter((shot) => /race_strategy|skill_purchase/.test(shot.url));
export const CM_SOURCES = [
  { label: 'Cygames · avisos oficiais do Global', url: 'https://umamusume.com/news/' },
  { label: 'Aviso Global da Scorpio Cup · republicação', url: 'https://umamusume.gg/the-league-selection-period-for-the-champions-meeting-scorpio-cup-has-begun/' },
];
