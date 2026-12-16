const BASE = 'https://media.gametora.com/umamusume/article/beginners_guide/';
const shot = (file, title, alt, note) => ({ url: BASE + file + '.png', title, alt, note });

export const PLAY_IMAGES = [
  shot('career_main_screen', '1. Painel da carreira',
    'Tela de carreira com a meta, energia, atributos e ações do turno.',
    'No topo, leia a meta e quantos turnos faltam. Confira a energia e o humor antes de escolher Training, Rest, Recreation ou Races.'),
  shot('legacies_selection', '2. Escolher Legacies',
    'Dois quadros de Legacies com retratos, grades e marca Guest.',
    'Cada quadro é uma Legacy; Guest identifica uma emprestada. Abra os detalhes para conferir as Sparks. A nota do retrato não mostra se a herança tem a aptidão que você precisa.'),
  shot('career_train_screen', '3. Comparar treinos',
    'Prévia do treino com atributos ganhos e os cinco tipos de treino.',
    'Os números com + mostram os ganhos previstos dessa ação. Alterne entre os ícones para comparar os ganhos, o risco e quem está treinando com você antes de confirmar.'),
  shot('race_strategy', '4. Estratégia de corrida',
    'Seletor de quatro estratégias, com Late Surger selecionado e aptidão A.',
    'O seletor mostra a aptidão ao lado de cada estilo. Late Surger corre mais atrás no meio da prova; para copiar o exemplo da Bakushin no guia, procure Front Runner e confirme se a aptidão é adequada.'),
  shot('skill_purchase', '5. Comprar skills',
    'Menu de skills mostrando condições, preço em SP e desconto de Hint.',
    'Cheque primeiro a condição escrita abaixo do nome. A etiqueta Hint indica desconto no custo em SP; ela não garante que a skill vai ativar na corrida.'),
];

export const DECK_IMAGES = [
  shot('support_selection', '1. As seis vagas',
    'Deck com seis cartas, uma vaga Friends e uma carta com etiqueta Scenario Link.',
    'Friends marca o empréstimo; Scenario Link destaca uma interação com o cenário. Os níveis estão nas próprias cartas. A tela ensina onde olhar, não é um deck recomendado.'),
  shot('training_train_supports', '2. Especialidade e vínculo',
    'Retratos de três suportes com ícones de especialidade e barras de vínculo.',
    'Os ícones indicam o tipo da carta; as barras abaixo dos retratos mostram vínculo. No início, compare quantas cartas úteis estão juntas. Mais tarde, confira se aparecem no treino do próprio tipo para aproveitar o Friendship Training.'),
  shot('support_hint', '3. O sinal de Hint',
    'Retrato de uma carta de Wit com um ponto de exclamação rosa.',
    'O ponto de exclamação indica uma chance de Hint ao escolher aquele treino. Mesmo com a carta certa no deck, a skill desejada pode não sair: confira também outras fontes.'),
];
