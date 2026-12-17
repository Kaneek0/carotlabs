import { SCENARIO_FIELD_GUIDES } from './scenarioFieldGuides.js';
import { SCENARIO_ILLUSTRATED_DECISIONS } from './scenarioIllustratedDecisions.js';
import { SCENARIO_SPARKS } from './scenarioSparks.js';
import { SCENARIO_SPECIAL_RACES } from './scenarioSpecialRaces.js';
import { SCENARIO_VISUAL_FOCUS } from './scenarioVisualFocus.js';

export const grandmastersFragmentPath = (color, kind) =>
  `assets/guide/grandmasters-fragments/fragment-${color}-${kind}.webp`;
export const grandmastersGoddessPath = (file) => `assets/guide/grandmasters-goddesses/${file}.webp`;

import { SCENARIO_DECK_RATIOS, formatDeckRatio } from './deckRatios.js';

export const SCENARIO_LINK_GROUPS_BY_ID = {
  scenario_grandmasters: [
    {
      character: 'Ancestors & Guides (Três Deusas)',
      prefixes: ['Ancestors & Guides'],
      roleLabel: 'Link Oficial · Group',
      effect:
        'O evento pós-treino permite escolher a cor de um fragmento. Com Pure Passion ativo, esse evento é garantido após treinar com a carta.',
    },
  ],
  scenario_grand_live: [
    {
      character: 'Light Hello',
      prefixes: ['Light Hello'],
      roleLabel: 'Link Principal · Friend',
      effect:
        'Ajuda com Performance, energia e humor. O show especial depende do repertório, não de equipar Light Hello.',
    },
    {
      character: 'Smart Falcon',
      prefixes: ['Smart Falcon'],
      roleLabel: 'Link de Concerto · Uma',
      effect:
        'Gera Tokens de Performance extras nos treinos e desbloqueia a Gold Skill "Full Speed Ahead!" no concerto final.',
    },
    {
      character: 'Agnes Tachyon',
      prefixes: ['Agnes Tachyon'],
      roleLabel: 'Link de Concerto · Uma',
      effect:
        'Gera Tokens de Performance extras nos treinos e desbloqueia a Gold Skill "Come What May" no concerto final.',
    },
    {
      character: 'Silence Suzuka',
      prefixes: ['Silence Suzuka'],
      roleLabel: 'Link de Concerto · Uma',
      effect:
        'Gera Tokens de Performance extras nos treinos e desbloqueia a Gold Skill "Trackblazer" no concerto final.',
    },
    {
      character: 'Mihono Bourbon',
      prefixes: ['Mihono Bourbon'],
      roleLabel: 'Link de Concerto · Uma',
      effect:
        'Gera Tokens de Performance extras nos treinos e desbloqueia a Gold Skill "Concentration" no concerto final.',
    },
  ],
  scenario_mnt: [],
  scenario_unity_cup: [
    {
      character: 'Riko Kashimoto',
      prefixes: ['Riko Kashimoto'],
      roleLabel: 'Link Principal · Friend',
      effect:
        'Presidente interina da Unity Cup; entrega dezenas de Stamina + Guts nos passeios, protege contra falhas e fortalece os treinos de equipe.',
    },
    {
      character: 'Rice Shower',
      prefixes: ['Rice Shower'],
      roleLabel: 'Link da Equipe · Uma',
      effect:
        'Membro inicial da equipe Unity; concede bônus em Unity Trainings e na versão Power SSR entrega "Swinging Maestro" para Medium/Long.',
    },
    {
      character: 'Taiki Shuttle',
      prefixes: ['Taiki Shuttle'],
      roleLabel: 'Link da Equipe · Uma',
      effect:
        'Membro inicial da equipe Unity; concede bônus de atributos em Unity Trainings, Spirit Bursts e eventos do cenário.',
    },
    {
      character: 'Haru Urara',
      prefixes: ['Haru Urara'],
      roleLabel: 'Link da Equipe · Uma',
      effect:
        'Membro inicial da equipe Unity; acelera sinergia de equipe em treinos (destaque também para sua versão Guts SSR de amizade).',
    },
    {
      character: 'Matikanefukukitaru',
      prefixes: ['Matikanefukukitaru'],
      roleLabel: 'Link da Equipe · Uma',
      effect:
        'Membro inicial da equipe Unity; recebe bônus de treino em equipe e eventos extras (sua versão Speed SSR tem ainda 10% Race Bonus).',
    },
  ],
  scenario_ura: [
    {
      character: 'Tazuna Hayakawa',
      prefixes: ['Tazuna Hayakawa'],
      roleLabel: 'Suporte de energia · Friend (sem bônus de Link)',
      effect:
        'Secretária de Tracen na URA Finale; seus passeios limpam condições negativas, curam energia, sobem humor e entregam dicas de saída/posicionamento.',
    },
    {
      character: 'Aoi Kiryuin',
      prefixes: ['Aoi Kiryuin'],
      roleLabel: 'Scenario Link · Friend',
      effect:
        'Treinadora da rival Happy Meek; eleva o evento de 50.000 fãs em Novembro (Ano 2) de "Iron Will" Lv1 para Lv3 e entrega Skill Points extras na conclusão.',
    },
  ],
};

export const SCENARIO_SHORT_NAMES = {
  scenario_grandmasters: 'Grandmasters',
  scenario_grand_live: 'Grand Live',
  scenario_mnt: 'Trackblazer',
  scenario_unity_cup: 'Unity Cup',
  scenario_ura: 'URA Finale',
};

export const SCENARIO_BADGE_STYLES = {
  scenario_grandmasters:
    'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-500/40',
  scenario_grand_live:
    'bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-500/40',
  scenario_mnt:
    'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100 dark:bg-orange-950/50 dark:text-orange-200 dark:border-orange-500/40',
  scenario_unity_cup:
    'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500/40',
  scenario_ura:
    'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-600',
};

function matchesPrefix(cardName, prefixes = []) {
  if (!cardName) return false;
  const lower = String(cardName).toLowerCase();
  return prefixes.some((prefix) => {
    const p = prefix.toLowerCase();
    return lower === p || lower.startsWith(`${p} (`) || lower.startsWith(`${p} `);
  });
}

export function getScenarioLinksForCard(cardOrName) {
  const cardName = typeof cardOrName === 'string' ? cardOrName : cardOrName?.name;
  if (!cardName) return [];
  const links = [];

  Object.entries(SCENARIO_LINK_GROUPS_BY_ID).forEach(([scenarioId, groups]) => {
    for (const group of groups) {
      if (matchesPrefix(cardName, group.prefixes)) {
        links.push({
          scenarioId,
          scenarioName: SCENARIO_SHORT_NAMES[scenarioId] || scenarioId,
          character: group.character,
          roleLabel: group.roleLabel,
          effect: group.effect,
          badgeClass:
            SCENARIO_BADGE_STYLES[scenarioId] || SCENARIO_BADGE_STYLES.scenario_ura,
        });
        break;
      }
    }
  });

  return links;
}

export function getLinkedCardsForScenario(scenarioId, allCards = []) {
  const groups = SCENARIO_LINK_GROUPS_BY_ID[scenarioId] || [];
  if (!groups.length || !allCards.length) return [];

  const rarityWeight = { SSR: 0, SR: 1, R: 2 };
  const result = [];

  for (const group of groups) {
    const matchingCards = allCards
      .filter((c) => matchesPrefix(c.name, group.prefixes))
      .sort((a, b) => {
        const ra = rarityWeight[a.rarity] ?? 9;
        const rb = rarityWeight[b.rarity] ?? 9;
        if (ra !== rb) return ra - rb;
        return String(b.id).localeCompare(String(a.id));
      });

    if (matchingCards.length > 0) {
      result.push({
        ...group,
        cards: matchingCards,
      });
    }
  }

  return result;
}

const SCENARIO_PLAYBOOKS = {
  "scenario_grandmasters": {
    "shortName": "Grandmasters",
    "orderLabel": "Cenário 5 · Legacies Immortal",
    "badge": "ÁRVORE DE INSIGHT",
    "bestFor": "Builds de corrida com treinos fortes em vários atributos",
    "turns": "3 anos + Grandmasters",
    "difficulty": "Intermediária · fragmentos e janelas de ativação",
    "raceBonusTarget": "Secundário a treino e fragmentos; sem mínimo obrigatório",
    "baseCaps": {
      "Speed": 1500,
      "Stamina": 1400,
      "Power": 1500,
      "Guts": 1300,
      "Wisdom": 1300
    },
    "summary": "Você mantém as metas da Uma e usa fragmentos para ativar as sabedorias das três deusas. O ganho maior vem de sincronizar a cor com um turno que aproveite seu efeito, sem travar a árvore por tempo demais.",
    "linkCardNote": "Ancestors & Guides / Progenitors and Guides facilita direcionar a cor com o evento pós-treino. Se a carta não cabe no seu inventário, avalie usar a vaga de empréstimo nela.",
    "loop": "Olhe o próximo objetivo → confira fragmentos e quantidade → escolha a ação → ative a sabedoria no turno em que ela rende.",
    "fragmentGuide": {
      "title": "Tipos de fragmento",
      "intro": "Cada Insight Fragment tem duas informações: o símbolo indica qual bônus ele dá no treino, e a cor indica a deusa. Qualquer um dos seis tipos pode vir nas três cores.",
      "types": [
        ["Speed", "speed", "Bônus de Speed no treino."],
        ["Stamina", "stamina", "Bônus de Stamina no treino."],
        ["Power", "power", "Bônus de Power no treino."],
        ["Guts", "guts", "Bônus de Guts no treino."],
        ["Wit", "wit", "Bônus de Wit no treino."],
        ["Skill Pts", "skill_pts", "Pontos extras para comprar skills, não um atributo."]
      ],
      "colors": [
        ["Vermelho", "Darley Arabian", "red"],
        ["Azul", "Godolphin Barb", "blue"],
        ["Amarelo", "Byerley Turk", "yellow"]
      ],
      "example": "Um fragmento de Power vermelho e um azul dão bônus de Power enquanto estão na árvore. O que muda é a cor que cada um conta para a sabedoria.",
      "iconSource": "https://mihonostudios.com/pt-br/scenarios/grandmasters#fragments",
      "source": "https://umamusume.jp/contents/game/scenario/grandmasters/"
    },
    "mechanics": [
      {
        "title": "Fragmentos e cores",
        "bullets": [
          "Treinar, correr, descansar ou passear pode preencher a árvore. Olhe o ícone da ação antes de confirmar; um ×2 acelera o ciclo quando há espaço.",
          "O 1º e o 5º fragmento delimitam as cores possíveis da sabedoria. Se coincidirem, a cor é certa; se forem diferentes, vence a que aparece mais entre as duas candidatas. Empate é sorteio.",
          "Oito fragmentos deixam a sabedoria pronta. A ativação é manual e a árvore cheia não recebe mais fragmentos."
        ]
      },
      {
        "title": "Qual sabedoria usar?",
        "imageSource": "https://mihonostudios.com/pt-br/scenarios/grandmasters",
        "goddesses": [
          {
            "name": "Darley Arabian", "color": "Vermelha", "key": "red",
            "portrait": "darley-arabian", "icon": "icon-9040",
            "effect": "Recupera Energy e Mood, eleva o nível efetivo das instalações e dá Race Bonus naquele turno.",
            "when": "Antes de uma corrida especial ou para aproveitar um treino forte mesmo com pouca Energy."
          },
          {
            "name": "Godolphin Barb", "color": "Azul", "key": "blue",
            "portrait": "godolphin-barb", "icon": "icon-9041",
            "effect": "Ativa Hints dos suportes presentes no treino que você escolher.",
            "when": "Quando várias cartas daquela instalação ensinam skills úteis para sua distância e seu estilo."
          },
          {
            "name": "Byerley Turk", "color": "Amarela", "key": "yellow",
            "portrait": "byerley-turk", "icon": "icon-9042",
            "effect": "Permite Friendship Training com os suportes presentes, mesmo fora da especialidade.",
            "when": "Quando uma instalação já está cheia de suportes. Uma instalação vazia não aproveita o efeito."
          }
        ]
      },
      {
        "title": "Corridas especiais e calendário",
        "bullets": [
          "GUR, WBC e SWBC acontecem no fim de cada ano, depois da ação de fim de dezembro. Não substituem as metas da Uma; perder uma dessas provas não encerra a carreira por si só.",
          "Uma vitória rende bônus adicionais das deusas cujo Insight alcançou o número daquele ano. Antes de fechar dezembro, compare ativar a vermelha com completar o nível que falta."
        ]
      }
    ],
    "timeline": [
      {
        "phase": "Junior",
        "goal": "Comece a árvore sem esquecer os vínculos.",
        "details": [
          "Em treinos de qualidade parecida, dê preferência a grupos de suporte e ao ×2.",
          "Para disputar todos os bônus do GUR, tente chegar com as três cores no nível 1. Não sacrifique um objetivo obrigatório para isso."
        ]
      },
      {
        "phase": "Classic",
        "goal": "Converta camp e WBC em ganhos grandes.",
        "details": [
          "Entre no Summer Camp com energia e uma árvore que não trave seus primeiros turnos.",
          "Se uma amarela estiver pronta e o treino estiver vazio, avalie esperar um turno. Se a árvore atrasar um ciclo inteiro, use num treino útil."
        ]
      },
      {
        "phase": "Senior",
        "goal": "Feche as lacunas antes do SWBC.",
        "details": [
          "Nível 3 em cada cor qualifica os bônus das três no SWBC. Se você quer uma Gold de cenário, a deusa escolhida precisa de nível 4 ou mais.",
          "Encaixe a vermelha na ação de fim de dezembro quando o ganho de corrida compensar."
        ]
      },
      {
        "phase": "Final",
        "goal": "Use os cinco turnos entre SWBC e Grandmasters.",
        "details": [
          "Finalize o atributo limitante antes de perseguir mais Speed.",
          "Compre skills que realmente se aplicam à prova final; para a build que vai exportar, confira separadamente distância, pista e estilo."
        ]
      }
    ],
    "deckNotes": [
      "Sprint/Mile: bons treinos de Speed e Power sustentam a largada da build. Use Wit se estiver gastando turnos demais recuperando energia.",
      "Medium/Long: planeje a fonte de Stamina e Recovery antes de ocupar a vaga emprestada. O Link não substitui a Stamina exigida pela distância."
    ],
    "exclusiveSkills": [
      {
        "name": "Wisdom of the Sun / Sea / Earth",
        "skillNames": ["Wisdom of the Sun", "Wisdom of the Sea", "Wisdom of the Earth"],
        "type": "gold",
        "desc": "Rare Skill correspondente à deusa escolhida.",
        "condition": "Escolha uma deusa com Insight 4+ no evento antes da última prova. Com 12 níveis somados, o Hint raro pode vir no nível 3."
      },
      {
        "name": "Firm Course Menace",
        "type": "gold",
        "desc": "Passiva que precisa de condições compatíveis.",
        "condition": "Chegue ao fim com pelo menos nível 3 nas três deusas."
      },
      {
        "name": "In Body and Mind",
        "type": "gold",
        "desc": "Hint adicional por consistência nas provas especiais.",
        "condition": "Vença GUR, WBC e SWBC."
      }
    ],
    "commonMistakes": [
      "Tentar fazer uma cor apenas pela maioria sem olhar o 1º e o 5º fragmento.",
      "Segurar oito fragmentos por vários turnos sem uma janela clara para ativar.",
      "Comprar uma skill de cenário só por ser rara, sem checar as condições."
    ],
    "example": "Árvore amarela pronta e três suportes em Power num turno em que você precisa de Power? Esse é um bom momento para ativar. Se estiver sozinha em Speed, o efeito rende menos mesmo no atributo preferido da Uma.",
    "sources": [
      {
        "label": "GameTora · Árvore, corridas e skills",
        "url": "https://gametora.com/umamusume/grand-masters"
      },
      {
        "label": "Cygames · anúncio Global no Steam",
        "url": "https://store.steampowered.com/news/app/3224770/view/678516304865394709"
      }
    ],
    "images": [
      {
        "url": "https://media.gametora.com/umamusume/article/grand_masters/grand_masters_knowledge_table.png",
        "alt": "Árvore de Insight com duas ramificações de cristais.",
        "note": "Na árvore, confira a primeira e a quinta posição da fila inferior e veja no topo qual sabedoria da deusa ficou pronta."
      },
      {
        "url": "https://media.gametora.com/umamusume/article/grand_masters/grand_masters_knowledge_fragment_obtainment.png",
        "alt": "Opções de treino com ícones de fragmentos.",
        "note": "Use os ícones das ações para escolher a cor e identificar turnos que rendem dois fragmentos."
      }
    ]
  },
  "scenario_grand_live": {
    "shortName": "Grand Live",
    "orderLabel": "Cenário 4 · Our Grand Concert",
    "badge": "MÚSICAS E PERFORMANCE",
    "bestFor": "Carreiras focadas em treino, Speed e Skill Points",
    "turns": "3 anos + URA Finale",
    "difficulty": "Intermediária · tokens e prazo dos shows",
    "raceBonusTarget": "Menos importante que rendimentos de treino e Friendship",
    "baseCaps": {
      "Speed": 1600,
      "Stamina": 1300,
      "Power": 1300,
      "Guts": 1500,
      "Wisdom": 1300
    },
    "summary": "Treinos geram tokens de Performance. Você troca os tokens por técnicas e músicas; as músicas melhoram o treino ao longo da carreira e alimentam os concertos.",
    "linkCardNote": "Light Hello é um Link de suporte útil para energia e Performance. É uma escolha de consistência, não uma exigência para desbloquear o concerto especial.",
    "loop": "Escolha bons treinos → veja quais tokens faltam → aprenda técnicas ou músicas → confira o próximo concerto.",
    "mechanics": [
      {
        "title": "Tokens e escolha de treino",
        "bullets": [
          "Veja o ganho de Performance no treino antes de clicar. Quando dois treinos rendem atributos semelhantes, escolha o que ajuda a pagar a próxima música útil.",
          "Treinos com suportes e Friendship tendem a acumular mais tokens. Correr tampa um prazo de fãs, mas costuma custar um turno de Performance."
        ]
      },
      {
        "title": "Técnicas, músicas e bônus",
        "bullets": [
          "Técnicas dão efeitos imediatos, como energia ou atributos, e ajudam a avançar as opções. Músicas podem melhorar ações futuras e também têm bônus que entram após o show.",
          "Quando uma música vale a pena mas ainda não cabe no saldo, reserve a lição; a tela de treino ajuda a rastrear o que falta. Não gaste a cor escassa numa técnica de pouco impacto."
        ]
      },
      {
        "title": "Hype e o show especial",
        "bullets": [
          "Três músicas completam o Hype de um show; músicas automáticas também entram nessa conta.",
          "Para a versão especial de GIRLS’ LEGEND U, aprenda pelo menos 18 músicas, sem contar a própria GIRLS’ LEGEND U, antes do fim de dezembro do Senior."
        ]
      }
    ],
    "timeline": [
      {
        "phase": "Junior",
        "goal": "Comece o ciclo de músicas cedo.",
        "details": [
          "Suba os vínculos e compre uma música com benefício de treino recorrente assim que o saldo permitir.",
          "Confira quantas faltam para encher o Hype antes do primeiro show."
        ]
      },
      {
        "phase": "Classic",
        "goal": "Faça os bônus renderem no Summer Camp.",
        "details": [
          "Chegue com energia e busque treinos com várias cartas. Use técnicas de energia quando elas evitarem perder um treino realmente bom.",
          "Revise a lista de músicas depois de cada show: novas opções entram na rotação."
        ]
      },
      {
        "phase": "Senior",
        "goal": "Faça a conta do repertório antes do prazo.",
        "details": [
          "Se faltam poucas músicas, pare de gastar tokens raros em técnicas dispensáveis. Se o show especial já estiver garantido, volte a priorizar treino e skills da prova.",
          "Marque as corridas de objetivos e de fãs com antecedência para elas não tomarem sua última janela de Performance."
        ]
      },
      {
        "phase": "Final",
        "goal": "Converta o que restou em resultado.",
        "details": [
          "Confira o show de dezembro e depois prepare-se para as provas finais da URA.",
          "Gaste SP priorizando skills que tenham condições válidas para a sua distância e estratégia."
        ]
      }
    ],
    "deckNotes": [
      "Sprint/Mile: Speed + Wit costuma dar volume de treino. Se Light Hello ocupa uma vaga, confira se você ainda tem Power suficiente.",
      "Medium/Long: garanta Stamina com treinos e herança. Se o inventário for curto, compare emprestar Light Hello com emprestar a carta que resolve sua Recovery."
    ],
    "exclusiveSkills": [
      {
        "name": "GIRLS’ LEGEND U · versão especial",
        "type": "normal",
        "desc": "Variante do concerto, não uma Skill de corrida.",
        "condition": "Aprenda 18 outras músicas antes do concerto de dezembro no Senior."
      },
      {
        "name": "I Wanna Win with You",
        "type": "gold",
        "desc": "Hint do show especial, separado da música que toca no encerramento.",
        "condition": "Com menos de 18 músicas no repertório, o show dá o Hint On the Way to Our Dream."
      },
      {
        "name": "Grand Live Scenario",
        "type": "normal",
        "desc": "Spark de cenário que pode ajudar Speed e Guts na herança.",
        "condition": "Pode aparecer no resultado da carreira; não conte com ele como recompensa certa."
      }
    ],
    "commonMistakes": [
      "Esperar o Senior para começar a contar músicas.",
      "Comprar uma técnica cara só para gastar o saldo sem olhar a cor que falta.",
      "Achar que Light Hello é obrigatória para a versão especial do show."
    ],
    "example": "Faltam tokens de uma cor para a próxima música e há dois treinos quase iguais? Pegue a cor que falta. Se o outro treino tiver várias Friendship Trainings e resolver um atributo crítico, vale deixar a música para depois.",
    "sources": [
      {
        "label": "GameTora · Tokens, lições e concertos",
        "url": "https://gametora.com/umamusume/our-grand-concert"
      },
      {
        "label": "Cygames · apresentação oficial do cenário",
        "url": "https://www.youtube.com/watch?v=WEvRxbEJbxs"
      }
    ],
    "images": [
      {
        "url": "https://gametora.com/images/umamusume/articles/grand_live/lessons.png",
        "alt": "Menu de lições do Grand Live.",
        "note": "Compare o custo em tokens das opções. Músicas têm capa; técnicas usam ícones de efeitos."
      },
      {
        "url": "https://gametora.com/images/umamusume/articles/grand_live/lesson_button.png",
        "alt": "Atalho para Lessons na tela de carreira.",
        "note": "Acesse as lições ao lado das ações de passeio e corrida."
      }
    ]
  },
  "scenario_mnt": {
    "shortName": "Trackblazer",
    "orderLabel": "Cenário 3 · Start of the Climax",
    "badge": "CORRIDAS E LOJA",
    "bestFor": "Rotas de corridas, títulos e pais/sparks",
    "turns": "3 anos + Twinkle Star Climax",
    "difficulty": "Alta · calendário, moedas e itens",
    "raceBonusTarget": "Priorize no deck; 50% é referência, não requisito",
    "baseCaps": {
      "Speed": 1200,
      "Stamina": 1900,
      "Power": 1200,
      "Guts": 1200,
      "Wisdom": 1500
    },
    "summary": "Você troca as metas individuais da Uma por objetivos de pontuação em corridas. O ciclo é correr para financiar a loja e usar os itens para extrair mais dos seus melhores treinos.",
    "linkCardNote": "Trackblazer não tem Scenario Link oficial. Compare Race Bonus no LB real, mas não abra mão de todas as cartas que entregam treinos fortes.",
    "loop": "Cheque a meta de pontos → escolha corridas que pode ganhar → abasteça a loja → gaste os itens num turno que faça diferença.",
    "mechanics": [
      {
        "title": "Grade Points não são moedas",
        "bullets": [
          "O jogo mostra a meta da etapa: após o debut, a rota padrão passa por 60, 300 e mais 300 Grade Points. Existem metas reduzidas para algumas Umas com calendário restrito; siga o número que aparece na sua carreira.",
          "A vitória paga 100 moedas em qualquer grau, mas dá mais Grade Points nas provas de grau alto. Pontos excedentes não passam para a etapa seguinte.",
          "Uma vitória provável numa prova menor pode ser melhor que buscar uma G1 incompatível só por ser G1."
        ]
      },
      {
        "title": "Ordem de compra da loja",
        "bullets": [
          "Primeiro, cubra o turno que você precisa executar: energia, humor ou cura de condição. Depois, procure vínculo cedo e itens de treino para o Summer Camp.",
          "Megaphone e Ankle Weights podem valorizar a mesma janela de treino. Use o bônus específico no melhor turno daquele atributo, não só porque o item apareceu.",
          "Reset Whistle troca a distribuição dos suportes; use se ainda houver como aproveitar um treino forte. Não ative um novo bônus da mesma família por cima do anterior sem necessidade."
        ]
      },
      {
        "title": "Rivais, corridas seguidas e final",
        "bullets": [
          "O sinal VS indica uma corrida com rival; vencer pode dar Hint ligado à corrida. Use rivais como desempate entre corridas que já fazem sentido no calendário.",
          "Intercale treino quando não valer o risco de uma sequência longa. Se o humor cair ou surgir condição ruim, ajuste o calendário em vez de insistir num bloco fraco.",
          "Twinkle Star Climax soma o desempenho de três corridas. Reserve hammers para essas provas quando puder, em vez de contar com uma única final eliminatória."
        ]
      }
    ],
    "timeline": [
      {
        "phase": "Junior",
        "goal": "Passe no debut e financie os primeiros itens.",
        "details": [
          "Escolha corridas vencíveis para bater a primeira meta. Compare vínculo permanente agora contra a energia que você precisa para o próximo bloco.",
          "Não compre tudo da loja: guarde moedas para o que sustenta o próximo turno importante."
        ]
      },
      {
        "phase": "Classic",
        "goal": "Monte a rota e use o primeiro camp.",
        "details": [
          "Marque grupos de provas compatíveis com pista e distância da Uma. Deixe folgas para treinos fortes ou recuperar humor.",
          "Entre no camp com energia, megaphone e pelo menos um item que combine com os atributos em falta."
        ]
      },
      {
        "phase": "Senior",
        "goal": "Garanta a meta e prepare os três Climax.",
        "details": [
          "Não tente completar a meta toda no fim de dezembro. Evite entrar num calendário congestionado sem reserva de consumíveis.",
          "Se já bateu a meta, compare o valor do próximo treino contra a corrida: continue correndo quando houver um título, moedas úteis ou uma corrida-alvo."
        ]
      },
      {
        "phase": "Final",
        "goal": "Use os itens antes de acabar a carreira.",
        "details": [
          "Cheque os hammers antes de cada prova, pois o efeito é para uma corrida.",
          "Ajuste a build à distância apresentada e use os últimos itens de atributo onde ainda houver margem."
        ]
      }
    ],
    "deckNotes": [
      "Sprint/Mile: Race Bonus tem valor numa rota cheia de corridas, mas mantenha uma base de Speed e Power para ganhar as primeiras provas.",
      "Medium/Long: planeje Stamina antes das G1s longas. Mais Race Bonus não compensa uma rota em que você chega atrás com frequência."
    ],
    "exclusiveSkills": [
      {
        "name": "Trackblazer · recompensa de herança",
        "type": "normal",
        "desc": "O cenário favorece rotas de corridas úteis para criar pais.",
        "condition": "Escolha a rota pelos fatores e títulos que você quer buscar; o resultado de herança não é garantido."
      },
      {
        "name": "Hints de rival",
        "type": "normal",
        "desc": "Uma fonte extra de desconto de Skill Points.",
        "condition": "Vença uma corrida marcada com rival. O Hint depende da prova ou do estilo."
      }
    ],
    "commonMistakes": [
      "Confundir Grade Points com moedas ou contar excedentes para a próxima meta.",
      "Gastar megaphone e pesos em um treino vazio ou sobrepor bônus da mesma família.",
      "Forçar uma sequência de G1s incompatíveis para copiar o calendário de outra Uma."
    ],
    "example": "Você tem moedas para um item de energia ou para um bônus de treino antes do camp. Se a energia atual não cobre os turnos que você quer treinar, compre energia primeiro; o multiplicador não rende quando você precisa descansar.",
    "sources": [
      {
        "label": "GameTora · Metas, loja e Twinkle Star Climax",
        "url": "https://gametora.com/umamusume/trackblazer"
      },
      {
        "label": "Cygames · apresentação oficial do cenário",
        "url": "https://www.youtube.com/watch?v=fnDMXQ-va7E"
      }
    ],
    "images": [
      {
        "url": "https://gametora.com/images/umamusume/articles/make_a_new_track/shop_menu.png",
        "alt": "Pro Shop com itens, preços e ofertas.",
        "note": "Na loja, confira as ofertas temporárias e o prazo da próxima troca de estoque."
      },
      {
        "url": "https://gametora.com/images/umamusume/articles/make_a_new_track/main_button.png",
        "alt": "Atalho para a loja de Trackblazer na carreira.",
        "note": "A loja fica disponível depois do debut. Compare o orçamento com o próximo bloco do calendário."
      }
    ]
  },
  "scenario_unity_cup": {
    "shortName": "Unity Cup",
    "orderLabel": "Cenário 2 · Shine On, Team Spirit!",
    "badge": "TREINO EM EQUIPE",
    "bestFor": "Treinar a Uma e fortalecer uma equipe completa",
    "turns": "3 anos + Unity Cup e URA Finale",
    "difficulty": "Intermediária · equipe e Spirit Bursts",
    "raceBonusTarget": "Secundário ao volume de treinos e à equipe",
    "baseCaps": {
      "Speed": 1300,
      "Stamina": 1300,
      "Power": 1300,
      "Guts": 1300,
      "Wisdom": 1800
    },
    "summary": "As metas individuais continuam valendo, mas os treinos com chamas também fortalecem a equipe. O ranking dos atributos da equipe eleva as instalações, então ajudar as colegas melhora seus treinos futuros.",
    "linkCardNote": "Rice Shower, Taiki Shuttle, Haru Urara e Matikanefukukitaru são colegas ligadas ao cenário. Riko é uma opção de suporte de energia e Stamina, não uma exigência.",
    "loop": "Olhe chamas e vínculo → fortaleça a equipe → use Bursts em atributos úteis → revise o oponente antes da próxima rodada.",
    "mechanics": [
      {
        "title": "Unity Training e chamas",
        "bullets": [
          "A chama branca sinaliza colegas no treino especial. Ele aumenta os atributos delas e o medidor de Spirit; ao reunir várias colegas, sua Uma também ganha mais.",
          "As instalações sobem conforme os atributos da equipe, não simplesmente por clicar no mesmo treino quatro vezes."
        ]
      },
      {
        "title": "Spirit Burst e Extreme Burst",
        "bullets": [
          "Com o medidor cheio, a próxima sessão especial adequada pode disparar um Spirit Burst: fortalece a colega, dá atributos à sua Uma e pode conceder Hint.",
          "Na versão Global atualizada, depois de um Burst normal pode aparecer um Extreme Spirit Burst: zera a chance de falha daquele treino e dá Hint Ignited ligado à instalação. Espere um atributo útil quando o calendário permitir."
        ]
      },
      {
        "title": "Rodadas de equipe",
        "bullets": [
          "Antes de escolher o adversário, olhe a equipe inteira e suas divisões fracas. Um adversário mais forte só vale a pena se você tiver chance real de avançar.",
          "A rota avançada da quarta rodada exige ranking de liga entre os dez primeiros, equipe A ou superior e pelo menos um Extreme Burst. Se essa rota não encaixar, priorize terminar a carreira normalmente."
        ]
      }
    ],
    "timeline": [
      {
        "phase": "Junior",
        "goal": "Monte a base e prepare a primeira rodada.",
        "details": [
          "Quando os treinos estiverem próximos, use as chamas como desempate. Não ignore vínculo das cartas que precisa para seus primeiros Friendship Trainings.",
          "Olhe a divisão menos confiável antes do confronto por equipes."
        ]
      },
      {
        "phase": "Classic",
        "goal": "Transforme medidores em Bursts úteis.",
        "details": [
          "Combine Spirit Bursts com treinos de atributos que ainda estão baixos. Evite gastar todos em Wit só porque ele aparece com frequência.",
          "No camp, proteja energia para aproveitar a janela; treinar a equipe continua ajudando instalações futuras."
        ]
      },
      {
        "phase": "Senior",
        "goal": "Decida se vale tentar a rota avançada.",
        "details": [
          "Revise rank de equipe, posição na liga e se já houve Extreme Burst antes da quarta rodada.",
          "Prepare a final contra Team Zenith e confira se a sua própria Uma ainda precisa de Stamina ou de skills para as provas individuais."
        ]
      },
      {
        "phase": "Final",
        "goal": "Feche Unity Cup e depois URA.",
        "details": [
          "Mesmo vencendo a equipe rival, ainda há as corridas da URA. Com vitória sobre Zenith e equipe S, espere rivais reforçadas na última prova.",
          "Separe habilidades para a corrida final de habilidades para a build que você pretende usar depois."
        ]
      }
    ],
    "deckNotes": [
      "Sprint/Mile: dê preferência a cartas que treinam bem e aproveitam as chamas, sem apostar todo o deck em Wit só pelo teto alto.",
      "Medium/Long: Rice Shower Power SSR é uma opção quando você precisa de uma fonte de Recovery; confira a compatibilidade da Gold e compare com uma carta de Stamina."
    ],
    "exclusiveSkills": [
      {
        "name": "Ignited Spirit · variante do atributo",
        "skillNames": ["Ignited Spirit SPD", "Ignited Spirit STA", "Ignited Spirit PWR", "Ignited Spirit GUTS", "Ignited Spirit WIT"],
        "type": "normal",
        "desc": "Hint ligado à instalação onde o treino aconteceu.",
        "condition": "Dispare um Extreme Spirit Burst no atributo desejado."
      },
      {
        "name": "Skills Gold da Unity Cup",
        "skillNames": ["Burning Spirit SPD", "Burning Spirit STA", "Burning Spirit PWR", "Burning Spirit GUTS", "Burning Spirit WIT"],
        "type": "gold",
        "desc": "A variante depende do atributo mais forte da equipe.",
        "condition": "Confira o evento de Team Zenith no fim de novembro do Senior; não é escolha livre do jogador."
      },
      {
        "name": "Unity Cup",
        "type": "normal",
        "desc": "Spark de cenário que beneficia Power e Wit na herança.",
        "condition": "Pode aparecer no resultado da carreira."
      }
    ],
    "commonMistakes": [
      "Confundir vínculo da carta com o medidor de Spirit.",
      "Treinar sempre a mesma instalação achando que a repetição sobe o nível dela.",
      "Escolher o adversário mais forte automaticamente sem conferir as divisões em risco."
    ],
    "example": "Wit tem uma chama, mas Power tem três e é seu atributo mais baixo. Se os riscos estiverem parecidos, Power fortalece mais colegas e cobre uma lacuna da build. Se o treino de Power estiver arriscado, espere um Extreme Burst ou recupere energia.",
    "sources": [
      {
        "label": "GameTora · Unity Training, Bursts e fases finais",
        "url": "https://gametora.com/umamusume/unity-cup"
      },
      {
        "label": "Cygames · atualização Global de julho",
        "url": "https://umamusume.com/news/100081/"
      }
    ],
    "images": [
      {
        "url": "https://gametora.com/images/umamusume/articles/aoharu_hai/explosion.png",
        "alt": "Ícone de Spirit Burst num treino da Unity Cup.",
        "note": "Procure a chama destacada de um medidor cheio antes de escolher a instalação."
      },
      {
        "url": "https://gametora.com/images/umamusume/articles/aoharu_hai/aoharu_zenith_explosion.png",
        "alt": "Indicador visual de Extreme Spirit Burst.",
        "note": "O Extreme vem depois do Burst normal; compare a instalação e o Hint que ela pode entregar."
      }
    ]
  },
  "scenario_ura": {
    "shortName": "URA Finale",
    "orderLabel": "Cenário 1 · The Beginning",
    "badge": "OBJETIVOS E DUELOS",
    "bestFor": "Aprender a carreira, cumprir objetivos e criar pais",
    "turns": "3 anos + três provas finais",
    "difficulty": "Baixa · calendário da Uma e duelos opcionais",
    "raceBonusTarget": "Útil em rotas com corridas; treino e consistência primeiro",
    "baseCaps": {
      "Speed": 1400,
      "Stamina": 1400,
      "Power": 1400,
      "Guts": 1400,
      "Wisdom": 1400
    },
    "summary": "É a carreira mais direta: cumpra as metas da sua Uma, construa vínculos e vença as três provas da URA. A versão Global atualizada também tem duelos de treino com Happy Meek.",
    "linkCardNote": "Aoi Kiryuin é o Link de cenário para o evento de Iron Will. Tazuna pode ajudar com energia e humor, mas não dá esse bônus de Link.",
    "loop": "Cheque sua próxima meta → escolha treino ou corrida → cuide de energia e humor → aproveite duelos que encaixem no treino.",
    "mechanics": [
      {
        "title": "Metas e nível das instalações",
        "bullets": [
          "As metas podem pedir fãs, participação ou colocação. Abra o objetivo antes de encaixar uma corrida extra e confira a aptidão para a prova inevitável.",
          "Cada instalação sobe um nível a cada quatro usos até o nível 5. Alterne conforme as necessidades, mas não espalhe todos os cliques se já decidiu quais atributos precisam carregar sua build."
        ]
      },
      {
        "title": "Duelos com Happy Meek",
        "bullets": [
          "O ícone laranja indica que um treino bem-sucedido leva a um duelo. Escolha entre três desafios; os símbolos na tela indicam qual deles tem maior chance.",
          "Vitórias rendem atributos, SP e Hints. Chegue ao duelo MAX e vença esse desafio para enfrentar a Happy Meek reforçada; derrotá-la na final abre um bônus adicional."
        ]
      },
      {
        "title": "Fãs e habilidade única",
        "bullets": [
          "No Senior, os alvos padrão são 60 mil fãs no início de fevereiro, 70 mil no início de abril e 120 mil no fim de dezembro. Umas voltadas para Dirt podem ter alvos de 40/60/80 mil.",
          "Para abril, alcance também vínculo verde com Akikawa. Perder um dos eventos não impede desbloquear os seguintes."
        ]
      }
    ],
    "timeline": [
      {
        "phase": "Junior",
        "goal": "Alcance o debut e suba vínculo cedo.",
        "details": [
          "Em treinos próximos, escolha aquele com mais suportes. Se um duelo aparece num treino útil, pode acelerar sua base sem mudar a rota.",
          "Não assuma que Speed resolve qualquer objetivo: revise a primeira prova obrigatória após o debut."
        ]
      },
      {
        "phase": "Classic",
        "goal": "Prepare o Summer Camp e os fãs.",
        "details": [
          "Entre no camp com energia. Marque corridas extras só quando elas ajudam um objetivo, fãs ou a rota de pais.",
          "O evento de Aoi no início de novembro recompensa chegar a 50 mil fãs. Não corra fora de aptidão só para forçar esse bônus."
        ]
      },
      {
        "phase": "Senior",
        "goal": "Confira fevereiro, abril e dezembro.",
        "details": [
          "Faça a conta de fãs antes das datas e treine com Akikawa quando o treino também fizer sentido.",
          "Se estiver tentando a Happy Meek reforçada, não deixe a progressão até o duelo MAX para o fim."
        ]
      },
      {
        "phase": "Final",
        "goal": "Vença classificatória, semifinal e final.",
        "details": [
          "Confira pista e distância exibidas. A rota que você mais correu influencia a categoria da final.",
          "Se Happy Meek estiver reforçada, ajuste os atributos e as skills para aquela prova, não para a distância que você tinha planejado no início."
        ]
      }
    ],
    "deckNotes": [
      "Sprint/Mile: use seu melhor núcleo de Speed com Power ou Wit. Se já mantém energia e humor, uma sexta carta de treino pode render mais que uma Friend.",
      "Medium/Long: use crescimento, cartas e herança para cobrir Stamina. Uma Recovery compatível complementa essa base, não substitui tudo."
    ],
    "exclusiveSkills": [
      {
        "name": "Iron Will",
        "type": "gold",
        "desc": "Hint de Recovery no evento de Aoi, não compra automática.",
        "condition": "Chegue a 50 mil fãs no início de novembro do Classic; com uma carta da Aoi o Hint fica mais forte."
      },
      {
        "name": "Past My Limits",
        "type": "gold",
        "desc": "Recompensa da rota de duelo reforçada.",
        "condition": "Vença cinco duelos para desbloquear a rival reforçada, depois derrote-a na prova final."
      },
      {
        "name": "URA Finale",
        "type": "normal",
        "desc": "Spark de cenário que pode ajudar Speed e Stamina.",
        "condition": "Pode aparecer no resultado da carreira."
      }
    ],
    "commonMistakes": [
      "Usar um guia antigo que ignora os duelos e os limites atualizados do Global.",
      "Olhar só para os fãs e esquecer o vínculo verde de Akikawa em abril.",
      "Treinar para Long e descobrir no fim que o calendário concentrou as provas numa categoria diferente."
    ],
    "example": "Um duelo oferece Stamina com chance baixa e Power com chance alta. Se os dois atributos ajudam a próxima meta, escolher Power aumenta suas chances de progredir para os cinco duelos. Se a próxima corrida exige Stamina, não dependa só da vitória no duelo para resolver a lacuna.",
    "sources": [
      {
        "label": "GameTora · URA Finale, fãs e duelos",
        "url": "https://gametora.com/umamusume/ura-finals"
      },
      {
        "label": "Cygames · atualização Global de julho",
        "url": "https://umamusume.com/news/100081/"
      }
    ],
    "images": [
      {
        "url": "https://media.gametora.com/umamusume/article/ura_finale/ura_meek_duel_indicator.png",
        "alt": "Sinal de duelo com Happy Meek no treino.",
        "note": "O marcador laranja mostra em que treino você pode encontrar Happy Meek."
      },
      {
        "url": "https://media.gametora.com/umamusume/article/ura_finale/ura_meek_duel_choices.png",
        "alt": "Escolhas e símbolos de chance no duelo.",
        "note": "Use os símbolos ao lado das três opções para decidir entre o atributo desejado e a chance de vitória."
      }
    ]
  }
};

export const SCENARIO_GUIDES_BY_ID = Object.fromEntries(
  Object.entries(SCENARIO_PLAYBOOKS).map(([id, guide]) => [id, {
    ...guide,
    id,
    fieldGuide: SCENARIO_FIELD_GUIDES[id],
    badgeClass: SCENARIO_BADGE_STYLES[id],
    visualFocus: SCENARIO_VISUAL_FOCUS[id],
    specialRaces: SCENARIO_SPECIAL_RACES[id],
    scenarioSpark: SCENARIO_SPARKS[id],
    exclusiveSkills: guide.exclusiveSkills.filter((reward) => reward.name !== SCENARIO_SPARKS[id]?.previousName),
    illustratedDecisions: SCENARIO_ILLUSTRATED_DECISIONS[id],
    sources: SCENARIO_FIELD_GUIDES[id]
      ? [...guide.sources, { label: 'Uma Musume Hub · guia e tutorial Global', url: SCENARIO_FIELD_GUIDES[id].source }]
      : guide.sources,
    deckAdvice: ['Sprint / Mile', 'Medium / Long'].map((label, index) => ({
      label,
      ratio: formatDeckRatio(SCENARIO_DECK_RATIOS[id][index === 0 ? 'shortMile' : 'mediumLong'], { separator: ' · ' }),
      note: guide.deckNotes[index],
    })),
  }])
);

export const SCENARIO_GUIDE_ORDER = [
  'scenario_grandmasters',
  'scenario_grand_live',
  'scenario_mnt',
  'scenario_unity_cup',
  'scenario_ura',
];
