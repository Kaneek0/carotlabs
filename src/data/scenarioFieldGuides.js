// Each capture belongs to the chapter where the reader uses it.
export const SCENARIO_FIELD_GUIDES = {
  "scenario_ura": {
    "source": "https://mihonostudios.com/pt-br/scenarios/ura-finale",
    "pick": "Aprender a rota da Uma e cumprir seus objetivos sem gerenciar loja ou equipe.",
    "priority": "Metas primeiro; depois fãs, instalações e duelos.",
    "finish": "Vença a classificatória, a semifinal e a final da URA.",
    "chapters": [
      {
        "title": "Metas e instalações",
        "focus": false,
        "decisions": [],
        "check": "Antes do debut, abra a primeira meta seguinte. Se ela exige apenas fãs, compare provas compatíveis pela recompensa e pelos turnos que tiram do treino."
      },
      {
        "title": "Happy Meek: do marcador ao duelo MAX",
        "focus": true,
        "decisions": [
          0
        ],
        "check": "O marcador laranja só vira duelo se o treino der certo. Para tentar Past My Limits, chegue ao duelo MAX, vença esse desafio e depois derrote a Happy Meek reforçada na final."
      },
      {
        "title": "Fãs, Unique Skill e a final",
        "focus": false,
        "decisions": [],
        "check": "No Senior, confira fãs antes de fevereiro, abril e dezembro. Em abril o vínculo com Akikawa também precisa estar verde. Use o turno anterior a cada prova final para recuperar Energy ou corrigir o atributo mais urgente."
      }
    ]
  },
  "scenario_unity_cup": {
    "source": "https://mihonostudios.com/pt-br/scenarios/unity-cup",
    "pick": "Fortalecer a trainee junto com uma equipe de corrida.",
    "priority": "Leia chamas, medidores e aptidões em telas diferentes.",
    "finish": "Feche a competição de equipe e as provas individuais da URA.",
    "chapters": [
      {
        "title": "Unity Training: chamas e vínculo",
        "focus": false,
        "decisions": [
          0
        ],
        "check": "Duas ou mais colegas com chama podem melhorar o treino da trainee. Use a chama para desempatar treinos próximos, sem abandonar Friendship nem a próxima meta individual."
      },
      {
        "title": "Spirit Burst e Extreme Spirit Burst",
        "focus": false,
        "decisions": [],
        "check": "Barra cheia não obriga a ativar na hora. Espere uma instalação útil se o calendário permitir. O Extreme pode ocorrer uma vez por colega após um Burst normal; o Hint Ignited depende da instalação."
      },
      {
        "title": "Escalação e rota avançada",
        "focus": true,
        "decisions": [
          1
        ],
        "check": "Na quarta corrida, confira TOP 10, equipe A ou superior e pelo menos um Extreme. Antes de escolher o adversário, revise aptidões por divisão, não só o rank geral."
      }
    ]
  },
  "scenario_mnt": {
    "source": "https://mihonostudios.com/pt-br/scenarios/trackblazer",
    "pick": "Transformar uma rota de corridas em itens para treinar melhor.",
    "priority": "Separe os Grade Points da meta e as Shop Coins da loja.",
    "finish": "O placar do Twinkle Star Climax soma três provas.",
    "chapters": [
      {
        "title": "Grade Points, moedas e rota do ano",
        "focus": true,
        "decisions": [],
        "check": "O grau da prova não muda as moedas por colocação: a vitória dá 100, o 2º–3º dá 60 e o 4º–5º dá 30. Uma corrida menor segura pode financiar o próximo treino sem arriscar um G1 incompatível."
      },
      {
        "title": "Pro Shop: prepare um bloco de treino",
        "focus": false,
        "decisions": [
          1
        ],
        "check": "A loja abre depois do debut e troca o estoque a cada seis turnos. Para o Summer Camp, combine Energy para executar o treino, um multiplicador e um item para o atributo que falta."
      },
      {
        "title": "Rivais e as três provas do Climax",
        "focus": false,
        "decisions": [
          0
        ],
        "check": "Use o selo VS como desempate entre corridas compatíveis. Confira o placar antes de cada Climax; o hammer vale para uma corrida, não para a série inteira."
      }
    ]
  },
  "scenario_grand_live": {
    "source": "https://mihonostudios.com/pt-br/scenarios/grand-concert",
    "pick": "Aprender músicas que melhorem os próximos blocos de treino.",
    "priority": "Separe o custo em Performance do benefício imediato e do bônus após o show.",
    "finish": "Faça o Grand Concert e depois prepare as provas da URA.",
    "chapters": [
      {
        "title": "Performance: de Lessons ao próximo treino",
        "focus": false,
        "decisions": [
          0
        ],
        "check": "Dance, Passion, Vocal, Visual e Mental têm saldos separados. Abra Lessons para ver o tipo que falta; use essa informação como desempate, não para ignorar uma meta urgente."
      },
      {
        "title": "Techniques, músicas e bônus",
        "focus": false,
        "decisions": [
          1
        ],
        "check": "Techniques dão efeitos imediatos e não somam no repertório. Nas músicas, compare o benefício para os treinos com o Concert Bonus, que só entra depois do show."
      },
      {
        "title": "Hype, repertório e show especial",
        "focus": true,
        "decisions": [],
        "check": "Tente completar 18 músicas até o início de dezembro do Senior. Make Debut! conta, GIRLS’ LEGEND U não. O Hype do próximo concerto não substitui a contagem do repertório."
      }
    ]
  }
};

const path = (file) => 'assets/guide/scenario-mechanics/' + file;

export const SCENARIO_FIELD_MEDIA = {
  scenario_ura: {
    1: [{ index: 0, localPath: path('ura-duel-marker.png'), edition: 'Versão japonesa' }],
    2: [{
      url: 'https://mihonostudios.com/img/scenarios/ura-finale/icon-9004.webp',
      localPath: path('ura-final-symbol.webp'),
      alt: 'Símbolo da URA Finale no jogo.',
      note: 'A URA Finale é uma sequência de três provas, não uma corrida isolada.',
      compact: true,
    }],
  },
  scenario_unity_cup: {
    1: [
      { index: 0, localPath: path('unity-spirit-burst.png'), compact: true },
      { index: 1, localPath: path('unity-extreme-burst.png'), compact: true },
    ],
  },
  scenario_grand_live: {
    1: [{ index: 0, localPath: path('concert-lessons.png'), edition: 'Versão japonesa' }],
    2: [{
      url: 'https://mihonostudios.com/img/scenarios/grand-concert/song-1029.webp',
      localPath: path('concert-girls-legend-u.webp'),
      alt: 'Capa de GIRLS’ LEGEND U no jogo.',
      note: 'GIRLS’ LEGEND U encerra o concerto; não conte essa música entre as 18 exigidas.',
      compact: true,
    }],
  },
};
