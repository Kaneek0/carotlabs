const HUB = 'https://mihonostudios.com';

function visualFocus(slug, asset, content) {
  return {
    ...content,
    url: `${HUB}/img/scenarios/${slug}/${asset}.webp`,
    localPath: `assets/guide/scenario-mechanics/${slug}-${asset}.webp`,
    sourceName: 'Uma Musume Hub',
    sourceUrl: `${HUB}/pt-br/scenarios/${slug}`,
    edition: 'Versão japonesa',
  };
}

export const SCENARIO_VISUAL_FOCUS = {
  scenario_ura: visualFocus('ura-finale', 'duel-choices', {
    title: 'Duelo com Happy Meek: chance ou recompensa?',
    alt: 'Três opções de duelo: Stamina, Wit e Energy, com previsões diferentes.',
    note: 'Nesta tela, os símbolos ○, △ e × indicam previsões diferentes de vitória.',
    look: 'Leia a recompensa da opção e a previsão de vitória separadamente. No exemplo, o jogo prevê melhor chance para Stamina do que para Wit ou Energy.',
    decision: 'Se Stamina e Wit ajudarem igualmente na próxima meta, escolha a opção de maior chance. Se só uma resolve a lacuna, pese o risco antes de aceitar.',
    avoid: 'Não conte com o prêmio do duelo para cumprir um objetivo obrigatório. Deixe margem no treino para o caso de perder.',
  }),
  scenario_unity_cup: visualFocus('unity-cup', 'member-details', {
    title: 'Leia a ficha da colega antes de mexer na escalação',
    alt: 'Ficha de uma colega com os atributos e aptidões dela na Unity Cup.',
    note: 'A parte de baixo mostra a ficha da colega na equipe, não os atributos da sua trainee.',
    look: 'Compare a aptidão para a pista e a distância da divisão. Depois confira os atributos da colega, em vez de olhar só o rank geral.',
    decision: 'Quando faltar cobertura numa divisão, priorize treinos de equipe que ajudem suas candidatas e revise a escalação automática antes da rodada.',
    avoid: 'Não trate Spirit e vínculo da carta como a mesma coisa. O treino pode ajudar a equipe sem resolver o atributo que falta na próxima meta da trainee.',
  }),
  scenario_mnt: visualFocus('trackblazer', 'race-select', {
    title: 'Uma corrida dá pontos para a meta e moedas para a loja',
    alt: 'Detalhe de uma prova G1 de 1600 m com pontos, moedas e fãs em campos separados.',
    note: 'No exemplo, o ícone Pt e a moeda aparecem lado a lado. São recompensas diferentes.',
    look: 'Confira distância e terreno antes da recompensa. Depois leia o Pt de resultado, as Shop Coins e os fãs como três números separados.',
    decision: 'Se estiver perto do prazo e faltarem pontos, escolha uma prova compatível com sua Uma. Com a meta encaminhada, só troque um treino bom por uma corrida se a recompensa justificar.',
    avoid: 'Pontos excedentes de uma meta não passam para a próxima. Não monte a agenda contando com essa sobra.',
  }),
  scenario_grand_live: visualFocus('grand-concert', 'hype-level', {
    title: 'Use a expectativa do show antes de comprar outra música',
    alt: 'Indicador de expectativa do próximo concerto no cenário Grand Concert.',
    note: 'O medidor é uma previsão de como o próximo show deve sair, não um bônus que já está ativo.',
    look: 'Confira o indicador de expectativa e quantas músicas novas você aprendeu desde o último show. Em Lessons, veja qual Performance falta para a próxima.',
    decision: 'Se a expectativa ainda não chegou ao resultado desejado, use os turnos restantes para completar o custo de uma música útil. Se já chegou, compare o benefício da compra com guardar Performance.',
    avoid: 'Uma Technique não conta como música nova. E o bônus que a música concede após o show ainda não ajuda na corrida que acontece antes dele.',
  }),
  scenario_grandmasters: visualFocus('grandmasters', 'active-effects', {
    title: 'Confira o que já está ativo na árvore',
    alt: 'Tela de efeitos ativos com três blocos: sabedoria do turno, níveis e bônus da árvore.',
    note: 'De cima para baixo: sabedoria deste turno, bônus dos níveis das deusas e ganhos de fragmentos e cristais.',
    look: 'Compare os três blocos separadamente. Um bônus da árvore não é o mesmo que o efeito de uma sabedoria ativada.',
    decision: 'Antes de confirmar a ação, veja se ela aproveita a sabedoria deste turno. Para decidir entre treinos próximos, considere também quais atributos seus fragmentos e cristais estão reforçando.',
    avoid: 'Uma sabedoria pronta não está ativa até você usá-la. Não prepare uma corrida contando com a vermelha sem conferir o primeiro bloco.',
  }),
};
