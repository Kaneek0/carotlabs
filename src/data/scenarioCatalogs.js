const attributes = ['Speed','Stamina','Power','Guts','Wit'];
const items = (label, rows) => ({ label, rows });
export const SHOP_GROUPS = [
  items('Energy e Mood', [
    ['Vita 20',35,'Energy +20'],['Vita 40',55,'Energy +40'],['Vita 65',75,'Energy +65'],
    ['Royal Kale Juice',70,'Energy +100 e Mood −1'],['Energy Drink MAX',30,'Max Energy +4 e Energy +5'],
    ['Energy Drink MAX EX',50,'Max Energy +8'],['Plain Cupcake',30,'Mood +1'],['Berry Sweet Cupcake',55,'Mood +2'],
  ]),
  items('Bônus de treino', [
    ['Coaching Megaphone',40,'Ganhos de treino +20% por 4 turnos'],
    ['Motivating Megaphone',55,'Ganhos de treino +40% por 3 turnos'],
    ['Empowering Megaphone',70,'Ganhos de treino +60% por 2 turnos'],
    ...attributes.slice(0,4).map(stat=>[stat+' Ankle Weights',50,'Treino de '+stat+': ganhos +50%, custo de Energy +20% neste turno']),
    ['Good-Luck Charm',40,'Zera a chance de falha no treino deste turno'],
  ]),
  items('Bônus de corrida', [
    ['Artisan Cleat Hammer',25,'Ganhos de atributos da corrida +20% neste turno'],
    ['Master Cleat Hammer',40,'Ganhos de atributos da corrida +35% neste turno'],
    ['Glow Sticks',15,'Fãs da corrida +50% neste turno'],
  ]),
  items('Atributos', [
    ...[['Notepad',10,3],['Manual',15,7],['Scroll',30,15]].flatMap(([name,price,gain])=>
      attributes.map(stat=>[stat+' '+name,price,stat+' +'+gain+'; ganhos acima de 1.200 são reduzidos pela metade'])),
  ]),
  items('Vínculo', [['Yummy Cat Food',10,'Friendship Gauge de Akikawa +5'],['Grilled Carrots',40,'Friendship Gauge dos suportes +5']]),
  items('Condições positivas', [
    ['Pretty Mirror',150,'Concede Charming ○'],["Reporter’s Binoculars",150,'Concede Hot Topic'],
    ['Master Practice Guide',150,'Concede Practice Perfect ○'],["Scholar’s Hat",280,'Concede Fast Learner'],
  ]),
  items('Curas', [
    ...[['Fluffy Pillow','Night Owl'],['Pocket Planner','Slacker'],['Rich Hand Cream','Skin Outbreak'],['Smart Scale','Slow Metabolism'],['Aroma Diffuser','Migraine'],['Practice Drills DVD','Practice Poor']].map(([name,condition])=>[name,15,'Remove '+condition]),
    ['Miracle Cure',40,'Remove todas as condições negativas'],
  ]),
  items('Instalações e parceiros', [
    ...attributes.map(stat=>[stat+' Training Application',150,'Nível da instalação de '+stat+' +1']),
    ['Reset Whistle',20,'Redistribui parceiras e suportes entre os treinos'],
  ]),
];

export const PERFORMANCE_TYPES = ['Dance','Passion','Vocal','Visual','Mental'];
const songs = (label, rows) => ({ label, rows });
const friendship = 'Friendship Training Effectiveness';
const specialty = 'Specialty Priority +5';
const chain = 'Support Chain Event Frequency Lv +1';
export const SONG_GROUPS = [
  songs('Desde o início', [
    ['Here Comes Our Time',[0,0,32,0,12],'Power +22',friendship+' +5%'],
    ['Full Speed Ahead! Umadol Power☆',[32,0,0,12,0],'Speed +22',friendship+' +5%'],
    ["Run n' Run!",[14,0,0,16,14],'Skill Pts +22',friendship+' +5%'],
    ['Go This Way',[0,0,21,0,21],'Power +1 nos treinos que dão Power',chain],
    ['Believe in Miracles!',[0,21,0,0,21],'Wit +1 nos treinos que dão Wit',specialty],
    ["Getaway! Fallin' Love",[21,0,0,21,0],'Guts +1 nos treinos que dão Guts',chain],
    ['Ring Ring Diary',[0,21,0,21,0],'Stamina +1 nos treinos que dão Stamina',chain],
    ['Zero Is Where the Center Stands!',[21,0,0,21,0],'Speed +1 nos treinos que dão Speed',chain],
  ]),
  songs('Após o 1º Promo Concert', [
    ['Run for Our Dream!',[0,21,0,21,0],'Skill Pts +2 por treino',specialty],
    ['Our Blue Bird Days',[21,0,0,42,0],'Speed +2 nos treinos que dão Speed',specialty],
    ['Hey, Guess What!',[42,0,0,21,0],'Guts +2 nos treinos que dão Guts',specialty],
  ]),
  songs('Após o 2º Promo Concert', [
    ['Grow Up and Shine!',[21,0,21,0,21],'Skill Pts +3 por treino',chain],
    ['Sunbeam Cheer',[0,42,0,0,21],'Wit +2 nos treinos que dão Wit',chain],
    ['Seven Colors Scenery',[0,0,21,0,42],'Power +2 nos treinos que dão Power',specialty],
    ['Hoppity Sunny Days♪',[0,42,21,0,0],'Stamina +2 nos treinos que dão Stamina',specialty],
  ]),
  songs('Após o 3º Promo Concert', [
    ["The World's at Our Whim",[0,32,12,0,0],'Stamina +22',friendship+' +5%'],
    ['Sky-Blue Spring',[12,0,0,32,0],'Guts +22',friendship+' +5%'],
    ['Dream Sky',[0,22,0,0,22],'Wit +22',friendship+' +5%'],
    ['Present March♪',[0,0,22,0,22],'Power +22',friendship+' +5%'],
    ['Fanfare for the Future!',[26,0,0,42,0],'Guts +26',friendship+' +10%'],
    ['Precious Treasure Box',[42,0,0,26,0],'Speed +26',friendship+' +10%'],
  ]),
];


export const SHOP_PICKS = [
  ['Grilled Carrots', 'No Junior', 'Dá +5 de vínculo a todos os suportes. Quanto mais cedo você cruza o limite de Friendship Training, mais turnos tem para aproveitar.', 'Perde valor quando seus suportes principais já podem fazer Friendship Training.'],
  ['Vita 40 / Vita 65', 'Antes de um treino forte', 'Recupera Energy sem gastar um turno em Rest. Escolha a menor dose que viabilize o próximo bloco; Vita 65 rende bem se quase toda a recuperação couber.', 'Não compre a dose maior se boa parte da Energy for passar do limite.'],
  ['Empowering Megaphone + Ankle Weights', 'No Summer Camp ou num treino forte', 'O megaphone dá +60% de ganhos por dois turnos. Os pesos reforçam uma instalação específica em +50% no turno, mas aumentam o custo de Energy. Combine quando o ganho base já estiver alto.', 'Se só um treino for bom, não ative cedo. Compare a Energy restante antes de comprar pesos.'],
  ['Good-Luck Charm', 'Quando o risco ameaça um treino excelente', 'Zera a chance de falha no turno. Pode salvar uma sessão com vários suportes sem forçar Rest.', 'Guarde para um treino que valha o gasto; o item não recupera Energy.'],
  ['Master Cleat Hammer', 'Nas provas do Twinkle Star Climax', 'Dá +35% nos ganhos de atributos da corrida daquele turno. Reserve um por prova quando o estoque e o orçamento permitirem.', 'Não combine com Artisan Cleat Hammer: os dois não acumulam.'],
];

export const SONG_PICKS = [
  ['Believe in Miracles!', 'Desde o início · deck com Wit',
    'Dá Wit extra nos treinos que rendem o atributo. Depois do show, Specialty Priority +5 ajuda os suportes a aparecerem nas próprias instalações.',
    'Se você treina pouco Wit, prefira um ganho recorrente que combine com sua build.'],
  ['Run for Our Dream!', 'Após o 1º Promo Concert · prioridade de Skill Pts',
    'Dá +2 Skill Pts por treino desde a compra e Specialty Priority +5 depois do show. Quanto mais cedo aprender, mais treinos aproveitam o bônus.',
    'Se faltar Passion ou Visual perto do show, não deixe de aprender outra música útil só para esperar por ela.'],
  ['Our Blue Bird Days', 'Após o 1º Promo Concert · deck com Speed',
    'Dá +2 Speed nos treinos que rendem Speed e Specialty Priority +5 depois do show. Funciona bem para quem repete Speed e Wit.',
    'Ela custa 42 Visual. Se esse for o gargalo, guarde Visual para Run for Our Dream! ou feche o repertório com outra música.'],
  ['Grow Up and Shine!', 'Após o 2º Promo Concert · prioridade de Skill Pts',
    'Dá +3 Skill Pts por treino desde a compra. É a melhor opção quando ainda há muitos turnos para acumular pontos.',
    'Custa 21 de Dance, Vocal e Mental. Com poucos turnos sobrando ou com o repertório atrasado, resolva primeiro o que falta para o show.'],
  ['Precious Treasure Box', 'Após o 3º Promo Concert · Speed no fim da carreira',
    'Entrega Speed +26 na compra, útil quando já não há tempo para um bônus por treino render. Depois do show, dá +10% de Friendship Training Effectiveness.',
    'Se Speed já estiver perto do limite, procure o atributo que falta. Fanfare for the Future!, por exemplo, dá Guts +26.'],
];
