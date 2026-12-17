// Editorial builds for the verified Global Pisces Cup; not a live usage ranking.
export const PISCES_BUILDS = {
  FrontRunner: {
    uma_106802: ['2 Speed · 2 Wit · 1 Guts · 1 Group', 'Groundwork + passivas de largada; Escape Artist para disputar posição. A Unique já cobre parte da aceleração: procure entrar na curva 3 entre as primeiras.', 'Medium S; Speed seriamente priorizada. Troque Guts por Stamina se faltar fôlego.'],
    uma_102001: ['2 Speed · 2 Wit · 1 Stamina · 1 Group', 'Escape Artist para segurar a ponta; use dois ou três gatilhos de largada compatíveis com Groundwork se o deck permitir. Angling and Scheming exige 1º na janela.', 'Medium S; monte um plano de largada sem depender de outra Front Runner abrir espaço.'],
    uma_100201: ['2 Speed · 1 Stamina · 2 Wit · 1 Group', 'Concentration ajuda a consistência da partida. Se conseguir Runaway, use o treino para sustentar a disputa e não conte só com a Unique de reta final.', 'Runaway exige mais Stamina: comece perto de 900, aumente se disputar a ponta com outra Runaway.'],
  },
  Runaway: {
    uma_100201: ['2 Speed · 2 Stamina · 1 Wit · 1 Group', '', 'Obtenha Runaway na Career. Teste Groundwork e separe mais Stamina quando houver disputa com outra Runaway.'],
    uma_106601: ['2 Speed · 2 Stamina · 1 Wit · 1 Group', '', 'Desbloqueie Runaway na Career. Priorize a largada e valide se ainda sobra Stamina para completar o spurt.'],
  },
  PaceChaser: {
    uma_100602: ['2 Speed · 2 Wit · 1 Stamina · 1 Group', 'Triple 7s deve ser a terceira Recovery perto de 1223 m. Prepare duas Recoveries anteriores, como Hydrate + Corner Recovery ○; verifique se as janelas e condições não se sobrepõem cedo demais.', 'Se as recuperações forem consistentes, comece testando 700–800 Stamina. Não copie esse corte para outras Umas.'],
    uma_100301: ['2 Speed · 2 Wit · 1 Guts · 1 Group', 'Planeje velocidade de meio de corrida para chegar perto das líderes. Solid Strike pode ser uma rota, mas não trate a ativação como garantida.', 'Medium S e Power; substitua Guts por Stamina se não conseguir manter o spurt completo.'],
    uma_103201: ['2 Speed · 1 Stamina · 2 Wit · 1 Group', 'A Unique ajuda Recovery; combine com Medium Corners ○ e uma aceleração separada, como No Stopping Me! se a fonte couber no deck.', 'Opção acessível de Pace Chaser. Treine para ganhar; Dominator é opcional, não substitui aceleração.'],
    uma_100601: ['2 Speed · 2 Wit · 1 Guts · 1 Group', 'Gourmand pode sustentar a corrida em Pace Chaser. Triumphant Pulse é velocidade no fim; use aceleração separada, como No Stopping Me!.', 'Medium S e Power; reserve SP para a aceleração antes de comprar mais finalizadores.'],
  },
  LateBloomer: {
    uma_105701: ['2 Speed · 2 Wit · 1 Guts · 1 Group', 'Velocidade no meio para não entrar tarde na curva 3. Busque Moving Past, and Beyond ou uma alternativa compatível; Encroaching Shadow não é a aceleração principal nesta pista.', 'Comece com 1200 Power e tente Medium S. Ajuste Stamina se o final ficar curto.'],
    uma_100601: ['2 Speed · 2 Wit · 1 Stamina · 1 Group', 'Nesta configuração Late Surger, não conte com Gourmand: é de Pace Chaser. Combine velocidade de meio com aceleração que funcione de trás.', 'Treine Stamina por conta própria ou use Recovery sem trava de estilo.'],
    uma_101101: ['2 Speed · 2 Wit · 1 Stamina · 1 Group', 'Para disputar a vitória, prefira velocidade e aceleração de Late Surger; Dominator cabe como extra, não como eixo da build.', 'Se a ideia for ajudar duas outras corredoras, compare com a build de debuff abaixo.'],
  },
  EndRunner: {
    uma_105701: ['2 Speed · 2 Wit · 1 Guts · 1 Group', 'Use posicionamento de meio de corrida e uma aceleração que não dependa da reta final. Encroaching Shadow entra tarde para ser a única rota.', 'Mantenha 1200+ Power como referência de treino e tente Medium S.'],
    uma_100701: ['2 Speed · 2 Wit · 1 Guts · 1 Group', 'A Unique ajuda a ganhar posição no meio. Procure aceleração separada ou No Stopping Me! como rota condicional, em vez de depender da reta final.', 'Aproveite o crescimento em Stamina e Power; guarde os melhores slots de Speed para compensar.'],
  },
};
export const PISCES_DEBUFFS = [
  { umaId: 'uma_106001', skills: 'Mystifying Murmur + All-Seeing Eyes',
    use: 'Pressão de Stamina. Treine Nice Nature como Late Surger e confira as faixas de posição e alcance no jogo; ela precisa estar perto o suficiente nos momentos em que os debuffs podem ativar.',
    deck: '2 Wit · 2 Speed · 1 Stamina · 1 Group. Priorize Wit e SP, com Speed e Stamina suficientes para não descolar cedo. Awakenings 3 e 5 desbloqueiam as Gold Skills.' },
  { umaId: 'uma_101101', skills: 'Dominator (Awakening 3)',
    use: 'Pressão de velocidade em Medium. A Grass Wonder de Late Surger ajuda as duas candidatas à vitória sem depender de esgotar a Stamina adversária.',
    deck: '2 Wit · 2 Speed · 1 Stamina · 1 Group. Priorize aquisição de skills e Wit; não sacrifique todo o treino de corrida pra empilhar debuffs de alcance incerto.' },
];
