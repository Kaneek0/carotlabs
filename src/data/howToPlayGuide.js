// Fundamentos do Global. Mecânicas específicas ficam na aba Cenários.
export const FIRST_CAREER = [
  ['Escolha uma Uma e um cenário', 'Se estiver em dúvida, comece com Sakura Bakushin O em URA Finale. Os objetivos dela giram em torno de corridas curtas: experimente Sprint, na grama, com Front Runner. Confira as letras de aptidão e a lista de objetivos antes de confirmar.'],
  ['Monte a equipe de apoio', 'Selecione duas Legacies (Umas já treinadas) e monte um deck de seis suportes, com até uma carta emprestada. Para esse exemplo, procure cartas de Speed e Wit; use o restante para cobrir o que falta. Uma SR bem evoluída pode ajudar mais que uma SSR sem Uncap.'],
  ['Faça o vínculo trabalhar a seu favor', 'Nos primeiros turnos, prefira treinos úteis com vários suportes presentes. Isso aumenta o vínculo e prepara os Friendship Trainings. Descanse se o risco subir demais e reserve turnos para cumprir as metas.'],
  ['Compre skills para a corrida de verdade', 'Use pontos de skill (SP) em efeitos cujas condições combinam com a distância, a estratégia e a pista. Se um objetivo estiver difícil, não espere a carreira acabar para gastar todos os pontos.'],
  ['Use o resultado na próxima tentativa', 'Ao terminar, você pode usar a Uma treinada em outros modos ou como Legacy numa nova carreira. Se perdeu uma corrida, reveja distância, stamina e condições das skills antes de repetir o treino.'],
];

export const PLAY_CHAPTERS = [
  {
    title: 'Antes da largada',
    subtitle: 'Aptidões, Legacies e cartas de suporte',
    sections: [
      ['Aptidão não é só distância', 'Confira terreno (Turf ou Dirt), distância (Sprint, Mile, Medium ou Long) e estilo. Para começar, escolha uma combinação em que a Uma já tenha A ou perto disso. Não confunda a distância da build com todas as corridas obrigatórias: a mesma carreira pode pedir mais de uma distância.'],
      ['Legacies passam Sparks', 'As duas Umas escolhidas para a herança podem contribuir com Sparks de atributos e aptidões, além de outros bônus. Se a build precisa melhorar Dirt ou Long, procure a Spark correspondente. As ativações posteriores não são garantidas; não faça o plano depender delas.'],
      ['Leia o nível real da carta', 'Uncap (LB) eleva o limite de nível. Confira se os efeitos de treino e os Hints úteis já estão disponíveis no nível da sua cópia. Pegue emprestada a carta que resolve o maior buraco do deck: bônus de treino, especialidade ou acesso a uma skill-chave.'],
    ],
  },
  {
    title: 'Como decidir cada turno',
    subtitle: 'Objetivos, energia, humor e treinamento',
    sections: [
      ['Leia a próxima meta', 'Antes de treinar, veja quantos turnos faltam e se há exigência de fãs ou colocação. Corra fora dos objetivos quando isso resolver uma necessidade (fãs, SP ou mecânica do cenário), não por hábito.'],
      ['Compare ganho, suporte e risco', 'Se dois treinos têm ganhos parecidos, no início vale o que reúne mais cartas úteis. Mais adiante, os treinos de amizade (indicados pelo arco-íris) podem pesar mais. Olhe a prévia dos atributos: nem sempre o treino com mais rostos é o melhor para a próxima corrida.'],
      ['Não confunda Energy com Mood', 'Energy é a energia de treino e pode ser recuperada com Rest. Mood é o humor, que pode melhorar com Recreation. Um treino de Wit pode ser uma opção leve para ganhar atributos e recuperar um pouco de energia, dependendo do cenário. Se a tela mostrar risco alto de falha e não houver urgência, recupere em vez de forçar.'],
    ],
    example: 'Faltam dois turnos para uma corrida obrigatória. Speed tem três suportes, mas o jogo aponta risco alto de falha. Um turno de Rest seguido de um treino seguro pode valer mais que arriscar perder o turno e chegar ao objetivo em pior estado.',
  },
  {
    title: 'Atributos e skills',
    subtitle: 'Entenda o que treinar e onde gastar SP',
    sections: [
      ['Speed, Stamina e Power', 'Speed ajuda no ritmo final. Stamina sustenta o esforço e ganha importância em distâncias longas. Power ajuda a acelerar e a lidar com subidas. Mesmo num Sprint focado em Speed, vale olhar se Power ficou para trás.'],
      ['Guts e Wit', 'Guts ajuda na disputa final e na economia de energia no fim da corrida. Wit influencia decisões de corrida e a ativação de muitas skills. A energia de treino da tela de Carreira e o atributo Stamina da corrida são coisas diferentes.'],
      ['A condição vem antes da raridade', 'Uma skill dourada de Long não ajuda numa prova Sprint se a condição exigir Long. Para aceleração, olhe se a condição pode disparar perto da entrada da fase final; aumentar velocidade e acelerar não são o mesmo efeito. Um Hint pode baratear a compra, mas não torna a skill mais adequada ao seu objetivo.'],
    ],
    example: 'Você está criando uma Sprint Front Runner. Entre uma dourada exclusiva de Long e uma skill mais barata que ativa em Sprint na sua estratégia, comece pela segunda. Compare a descrição e a posição exigida antes de gastar SP.',
  },
  {
    title: 'Depois da carreira',
    subtitle: 'O que repetir, herdar e levar para Team Trials',
    sections: [
      ['Para melhorar, mude uma coisa de cada vez', 'Se o problema foi não sustentar a reta final de uma prova longa, experimente mais Stamina ou Recovery compatível. Se ficou sem fãs, planeje as provas obrigatórias e inclua uma corrida extra a tempo. Compare a nova tentativa com a anterior.'],
      ['Monte uma equipe aproveitável antes de buscar o meta', 'Em Team Trials, organize suas Umas em Sprint, Mile, Medium, Long e Dirt de acordo com as aptidões. Comece com quem você já treinou. Depois, use Meu Time vs Meta para comparar seu inventário com as escolhas observadas e decidir quem treinar em seguida. Frequência de uso não é taxa de vitória.'],
      ['Quando sair do URA', 'Depois de entender as metas, a energia e os vínculos, escolha um cenário pelo que quer praticar. O guia de cada cenário explica sua mecânica própria e o que muda no planejamento. Não leve limites de atributos ou uma receita de deck de um cenário como regra universal.'],
    ],
  },
  {
    title: 'Se não conseguir avançar',
    subtitle: 'Diagnóstico rápido antes de reiniciar a carreira',
    sections: [
      ['A corrida não está disponível', 'Abra Details na meta: confira a data, a exigência de fãs e se a prova é obrigatória ou opcional. Se faltam fãs, escolha uma corrida elegível antes da data em vez de descobrir o bloqueio na hora.'],
      ['O risco do treino ficou alto', 'Confira a energia e as condições negativas. Se for só energia baixa, Rest é a saída mais direta. Se houver uma condição negativa, confira se a Enfermaria (Infirmary) está disponível. Se caiu apenas o humor, considere Recreation.'],
      ['A Uma perde ritmo no fim', 'Em Medium ou Long, investigue primeiro se a Stamina foi suficiente. Em qualquer distância, confira terreno, aptidão, estilo e se a aceleração entrava na fase final. O replay é uma pista, não um diagnóstico perfeito: compare várias tentativas com uma mudança por vez.'],
      ['Os bônus não aparecem no fim', 'Uma veteran pode servir como Legacy mesmo se não for sua melhor opção de Team Trials. Olhe os Sparks e o que a próxima carreira precisa. Não descarte automaticamente uma Uma porque a nota final ficou baixa.'],
    ],
  },
];

export const CAREER_PHASES = [
  ['Junior', 'Construa vínculo', 'Na estreia, passe da corrida de debut e acompanhe as primeiras metas. Em treinos parecidos, escolha o que junta mais suportes úteis; o vínculo vale mais cedo que no fim da carreira.'],
  ['Classic', 'Equilibre treino e calendário', 'Agora as metas ficam mais exigentes. Separe turnos para conseguir fãs e energia antes das corridas obrigatórias. Se o cenário tiver camp, tente chegar com energia para aproveitar os treinos.'],
  ['Senior', 'Feche a build', 'Aproveite os treinos de amizade e corrija o atributo que está segurando suas corridas. Antes da última prova, compre skills que realmente ativam, sem gastar tudo em efeitos incompatíveis.'],
];
