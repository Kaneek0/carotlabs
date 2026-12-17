// Editorial CM23 recipes. Card IDs are exact Global catalog variants.
const slot = (label, ...cards) => ({ label, cards: cards.map((id) => 'card_' + id) });
const group = slot('Energia e treinos de Grand Masters', '30137', '30067');
const speed = slot('Speed geral', '30028', '20056', '20023', '20031');
const easySpeed = slot('Speed acessível', '20056', '20023', '20031', '30028');
const stam = slot('Stamina e Recovery', '30016', '20007', '20054', '20028');
const wit = slot('Wit e pistas de Medium', '30134', '30010', '20002', '20012', '20018');
const easyWit = slot('Wit acessível', '20002', '20012', '20018', '20015', '30010');
const route = (title, note, ...slots) => ({ title, note, slots: [...slots, group] });
export const PISCES_DECKS = {
  FrontRunner: [
    route('Disputar a ponta', 'Maruzensky fornece a rota de Top Runner. Sem ela, priorize uma fonte de largada e mantenha a aceleração da sua Uma ou herança.',
      slot('Speed de Front Runner', '30107', '30028', '20023'), speed, wit, slot('Segundo Wit', '30010', '20002', '20018'), stam),
    route('Com mais SR', 'Monte em torno do seu nível real de Speed/Wit. As SR reforçam treino, mas não replicam a Gold de Maruzensky.',
      easySpeed, slot('Segundo Speed', '20031', '20023', '20056'), easyWit, slot('Segundo Wit', '20018', '20012', '20015'), slot('Stamina', '20007', '20054', '30016')),
  ],
  Runaway: [
    route('Sustentar a fuga', 'Dois slots de Stamina dão margem se houver outra Runaway. Treine para continuar forte depois da curva 3, não só para liderar na largada.',
      slot('Speed de Front Runner', '30107', '30028', '20023'), speed, stam, slot('Segundo Stamina', '30127', '20007', '20054', '20028'), wit),
    route('Runaway com SR', 'Ajuste o segundo slot de Stamina em corrida de teste; pode trocar por um Wit forte se estiver sobrando energia até a chegada.',
      easySpeed, slot('Segundo Speed', '20031', '20023', '20056'), slot('Stamina', '20007', '20054', '30016'), slot('Segundo Stamina', '20054', '20028', '30127'), easyWit),
  ],
  PaceChaser: [
    route('Posicionamento e aceleração', 'Agnes Tachyon dá Unstoppable; Oguri Cap de Wit dá Solid Strike, mas não pode acompanhar uma Oguri trainee. Yukino/Special Week são uma rota diferente, não a mesma Gold.',
      slot('Speed de Pace Chaser', '30101', '30107', '20056', '20023'), speed, slot('Wit com rota de aceleração', '30146', '30031', '30134', '20012'), wit,
      slot('Stamina ou aceleração de suporte', '30127', '30016', '20007', '20054')),
    route('Com mais SR', 'Recupere por hints e pelo kit da Uma; troque um dos Wit por uma fonte de aceleração do seu inventário se faltar essa rota.',
      easySpeed, slot('Segundo Speed', '20031', '20023', '20056'), easyWit, slot('Segundo Wit', '20018', '20015', '20012', '30031'), slot('Stamina acessível', '20007', '20054', '20028')),
  ],
  LateBloomer: [
    route('Acelerar ainda na curva 3', 'Yukino ou Special Week dão a rota de No Stopping Me!, que depende do pelotão. Se já tiver uma das duas fontes, não precisa usar ambas pela mesma Gold.',
      speed, slot('Segundo Speed', '20056', '20031', '20023'), slot('Wit: No Stopping Me!', '30031', '30134', '20018'), wit, stam),
    route('Com mais SR', 'Jungle Pocket oferece hints para Late Surger. Garanta uma rota de aceleração por herança ou troque um slot pela fonte que falta.',
      easySpeed, slot('Segundo Speed', '20031', '20023', '20056'), slot('Wit com dicas de Late Surger', '20018', '20012', '20002'), easyWit, slot('Stamina acessível', '20007', '20028', '20054')),
  ],
  EndRunner: [
    route('Avançar antes da reta', 'Mr. C.B. de Wit oferece Daring Strike, mas não entra com Mr. C.B. trainee. Yukino traz uma alternativa de aceleração pela rota de No Stopping Me!.',
      speed, slot('Speed de fim de pelotão', '20056', '20031', '20023'), slot('Wit para End Closer', '30097', '30031', '30134', '20018'), wit, stam),
    route('Com mais SR', 'Use Jungle Pocket para hints de End Closer e resolva a aceleração no kit, na herança ou em uma SSR do seu inventário.',
      easySpeed, slot('Segundo Speed', '20031', '20023', '20056'), easyWit, slot('Segundo Wit', '20018', '20012', '20015'), slot('Stamina acessível', '20007', '20028', '20054')),
  ],
  debuff: [
    route('Pressão de velocidade ou Stamina', 'Escolha a Gold de debuff pelo Awakening da trainee. As suportes dão hints, SP e sustentação para ela não descolar do grupo antes da ativação.',
      slot('Speed geral', '30028', '20056', '20031'), slot('Segundo Speed', '20023', '20031', '20056'), slot('Wit com hints de pressão', '20015', '20012', '30134'), slot('Segundo Wit', '30134', '20018', '20002'), slot('Stamina e passivas de pressão', '20058', '30016', '20007')),
    route('Apoio com mais SR', 'Marvelous Sunday é uma fonte de pressão contra estilos. Rudolf SR oferece Subdued de vários estilos. Compre apenas os debuffs que combinam com o alvo e sobram no SP.',
      easySpeed, slot('Segundo Speed', '20031', '20023', '20056'), slot('Primeiro Wit', '20015', '20012', '20018'), slot('Segundo Wit', '20012', '20002', '20018'), slot('Stamina', '20058', '20007', '20054')),
  ],
};

export const PISCES_CARD_REASONS = {
  card_30137: 'Group recomendado para Grand Masters. Bom encaixe para o empréstimo se não estiver no inventário.',
  card_30067: 'Alternativa Group: mantém o tipo do slot, sem replicar os eventos e bônus de Ancestors & Guides.',
  card_30028: 'Speed e rota de Professor of Curvature por eventos. Não pode acompanhar uma Kitasan trainee.',
  card_30107: 'Speed para Front Runner, com rota de Top Runner e hints de Groundwork.',
  card_30101: 'Speed para Pace Chaser, com rota de Unstoppable e hints de Medium.',
  card_30146: 'Wit com rota de Solid Strike. O bônus depende de disputar a liderança de perto.',
  card_30031: 'Wit com rota de No Stopping Me! e hint de Nakayama Racecourse ○.',
  card_30127: 'Stamina com rota de No Stopping Me!; permite usar outro Wit no deck.',
  card_30016: 'Stamina e rota de Swinging Maestro. Confira se precisa da Recovery no seu plano.',
  card_30097: 'Wit e rota de Daring Strike para End Closer. Incompatível com Mr. C.B. como trainee.',
  card_30134: 'Wit, Medium Straightaways ○ e Steady Gait. Não dá a versão Gold Solid Strike.',
  card_30010: 'Wit e hint de Right-Handed ○. Fall Runner não combina com a Pisces de Spring.',
  card_20007: 'Stamina SR com hint de Straightaway Recovery, útil se a rota de Recovery precisar de mais uma opção.',
  card_20054: 'Stamina SR com hint de Corner Recovery ○. Não substitui a Gold de Super Creek.',
  card_20056: 'Speed SR com hints de Late Surger e End Closer.',
  card_20023: 'Speed SR para treino quando o nível real da sua SSR é baixo.',
  card_20031: 'Speed SR para montar a base sem depender de uma segunda SSR.',
  card_20002: 'Wit SR para completar o par de treino. Não replica a rota Gold do slot.',
  card_20012: 'Wit SR com Medium Corners ○ e Tether.',
  card_20018: 'Wit SR com Sunny Days ○ e Late Surger Savvy ○.',
  card_20015: 'Wit SR com hints de debuff de velocidade contra Front Runners e Pace Chasers.',
  card_20028: 'Stamina SR com hints de posicionamento, sem substituir uma Gold de Recovery.',
  card_20058: 'Stamina SR com hints Subdued. Escolha de acordo com o estilo que você quer atingir.',
};

const skill = (id, role, source, why) => ({ id, role, source, why });
const early = skill('201601','Largada','Hints de suporte · Maruzensky Speed é uma fonte','Acelera na largada quando três skills já foram ativadas no começo. Planeje passivas válidas para Nakayama e não conte com ativação automática.');
const escape = skill('200541','Posicionamento','Awakening em variantes que têm a skill','Ajuda Front Runner a disputar posição nas curvas do meio, antes da janela de aceleração aos 1.333 m.');
const green = skill('200012','Passiva','Hints ou herança','A pista é Right-Handed. Ganha Speed desde a largada e ajuda a montar a sequência de Groundwork.');
const spring = skill('200172','Passiva','Hints ou herança','A edição é Spring. A condição é conhecida antes da corrida, diferente de habilidades que dependem da posição.');
const firm = skill('200152','Passiva','Hints de suporte · Super Creek é uma fonte','A pista está Firm. Ajuda Power sem depender de disputa de posição.');
const medium = skill('201112','Ritmo','Hints de suporte · Agnes Tachyon SR/SSR','Dá velocidade nas curvas de Medium para chegar em boa posição antes do fim. Não é a aceleração principal.');
const nsm = skill('200491','Aceleração condicional','Eventos de Yukino Bijin Wit ou Special Week Stamina','Pode ajudar no começo do spurt com outra corredora perto à frente. Não é garantida num pelotão espalhado.');
const solid = skill('202431','Aceleração condicional','Evento de Oguri Cap Wit · incompatível com Oguri trainee','Ajuda na transição de Pace Chaser em Medium se estiver liderando ou perto da ponta. Se correr longe da líder, procure outra rota.');
const moving = skill('900591','Aceleração herdada','Herança de Mejiro Dober','Pode acionar no começo de late-race numa posição intermediária. Confira a faixa de ativação; não vale supor que dispara em qualquer posição.');
const iron = skill('900271','Aceleração herdada','Herança de Mejiro Ryan','Ganha valor quando encaixa a posição exigida perto da curva 3. Use como plano condicional, não único.');
const recovery = skill('200352','Recovery','Hint de Super Creek ou T.M. Opera O SR','A recuperação de curva pode sustentar o final. Na Oguri de Natal, planeje se ela deve contar como uma das duas primeiras ativações.');
const maestro = skill('200351','Recovery','Evento de Super Creek Stamina','Um apoio para a fuga caso o HP caia cedo nos testes. Não some o efeito com a versão branca da mesma família.');
const angling = skill('900201','Aceleração herdada','Herança de Seiun Sky','O início de late-race cai na curva 3. A herança depende de estar em 1º; não resolve se outra Runaway tomar a ponta.');
const pulse = skill('100061','Finalizador','Unique da Oguri Cap [Starlight Beat]','Dá velocidade perto da chegada se cumprir a posição. Combine com aceleração anterior; não substitui o gatilho da curva 3.');
export const PISCES_SHARED_SKILLS = [green,spring,firm];
export const PISCES_SKILL_BUILDS = {
  FrontRunner: {
    uma_106802: [skill('110681','Aceleração e velocidade','Unique da Kitasan [Crane’s Ambition]','A janela acaba com 600 m restantes. Entrar na curva 3 bem posicionada permite aproveitar o começo de late-race.'),early,escape,green],
    uma_102001: [skill('100201','Aceleração','Unique da Seiun Sky','Ao liderar no início de late-race, pode acelerar dentro da curva 3, antes da reta final.'),early,escape,green],
    uma_100201: [skill('200431','Largada','Awakening da Silence Suzuka','Reduz atraso de largada; melhora a chance de disputar a ponta, mas não garante a liderança.'),angling,early,escape],
  },
  Runaway: {
    uma_100201: [skill('200431','Largada','Awakening da Silence Suzuka','Uma partida mais consistente ajuda a tomar espaço cedo. Desbloqueie Runaway na Career e use Front Runner na build do jogo.'),angling,maestro,early],
    uma_106601: [early,angling,maestro,green],
  },
  PaceChaser: {
    uma_100602: [skill('110061','Aceleração, velocidade e Recovery','Unique da Oguri Cap [Ashen Miracle]','Dispara depois de três Recoveries conforme as condições. Confira a ordem para o efeito ainda estar ativo ao entrar na curva 3.'),
      skill('201571','Terceira Recovery planejada','Awakening 4 da Oguri [Ashen Miracle]','Com 777 m restantes, o gatilho fica a cerca de 1.223 m. Depois de duas Recoveries anteriores, pode alinhar Festive Miracle com o spurt.'),
      skill('201352','Recovery','Hints de suporte · ou escolha outra recuperação de início de corrida','Tente ativar antes de Triple 7s. Não adicione Recoveries aleatórias sem conferir qual vira a terceira.'),recovery],
    uma_100301: [solid,medium,nsm],
    uma_103201: [skill('200571','Recovery','Awakening 5 da Agnes Tachyon','Sustenta a corrida de Pace Chaser quando satisfaz as condições. Guarde SP para uma aceleração separada.'),nsm,medium],
    uma_100601: [pulse,nsm,medium],
  },
  LateBloomer: {
    uma_105701: [moving,nsm,medium],
    uma_100601: [pulse,moving,nsm],
    uma_101101: [moving,nsm,medium],
  },
  EndRunner: {
    uma_105701: [skill('100571','Posicionamento','Unique de Mr. C.B.','Ajuda a progredir no meio da corrida. Ainda é preciso escolher uma aceleração para perto da curva 3.'),nsm,iron],
    uma_100701: [nsm,iron,skill('201481','Recovery','Awakening 5 da Gold Ship','Recuperação específica para End Closer. Só compensa se faltar Stamina para sustentar o spurt.')],
  },
  debuff: {
    uma_106001: [
      skill('201161','Debuff de Stamina','Awakening 3 da Nice Nature','Em Medium, precisa ficar bloqueada à frente por pelo menos 1 s no meio da corrida. Afeta adversárias à frente quando ativa.'),
      skill('201441','Debuff de Stamina','Awakening 5 da Nice Nature','Exige Late Surger na metade de trás durante a fase final. O alcance importa: ficar muito longe pode reduzir o impacto.'),
      medium,
    ],
    uma_101101: [skill('201151','Debuff de velocidade','Awakening 3 da Grass Wonder','Em Medium, reduz a velocidade de adversárias à frente quando ativa na fase final a partir da metade de trás. Não depende de esgotar o fôlego delas.'),medium,firm],
  },
};
