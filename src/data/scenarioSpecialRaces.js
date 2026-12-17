const HUB = 'https://mihonostudios.com';

function raceShot(slug, asset, alt, note) {
  return {
    url: `${HUB}/img/scenarios/${slug}/${asset}.webp`,
    localPath: `assets/guide/scenario-races/${slug}-${asset}.webp`,
    alt,
    note,
    edition: 'Versão japonesa',
    sourceName: 'Uma Musume Hub',
    sourceUrl: `${HUB}/pt-br/scenarios/${slug}`,
  };
}

export const SCENARIO_SPECIAL_RACES = {
  scenario_grandmasters: {
    title: 'Corridas especiais',
    intro: 'Cada prova de dezembro tem seu próprio contador. Ela não substitui o próximo objetivo obrigatório da Uma.',
    pictures: [
      raceShot('grandmasters', 'year-end-races', 'Logos de Growth Race, WBC e SWBC.', 'As três provas anuais do Grand Masters, na ordem em que aparecem na carreira.'),
      raceShot('grandmasters', 'grandmasters-race', 'Captura da corrida final Grandmasters.', 'Na última corrida, sua Uma enfrenta as três deusas.'),
    ],
    stages: [
      ['Growth Race (GUR)', 'Fim de dezembro do Junior. Primeira prova especial do cenário.'],
      ['WBC', 'Fim de dezembro do Classic. Confira os níveis de Insight antes de encerrar o ano.'],
      ['SWBC', 'Fim de dezembro do Senior. Se for usar a sabedoria vermelha na prova, ative-a no turno certo.'],
      ['Grandmasters', 'Cinco turnos depois da SWBC. Use o intervalo para fechar a build e conferir os Hints antes da largada.'],
    ],
  },
  scenario_unity_cup: {
    title: 'Corridas de equipe',
    intro: 'As rodadas da Unity Cup acontecem durante a carreira. A última é contra a Team Zenith, antes da sequência da URA Finale.',
    pictures: [
      raceShot('unity-cup', 'team-race-win', 'Tela de resultado de uma rodada da Unity Cup.', 'Leia o resultado da equipe para identificar quais divisões precisam de reforço.'),
      raceShot('unity-cup', 'zenith-final', 'Tela da final da Unity Cup contra a Team Zenith.', 'A final de equipe da Unity Cup é um evento separado da final individual da URA.'),
    ],
    stages: [
      ['Rodadas regulares', 'Revise aptidão para o piso e a distância antes de confirmar a escalação.'],
      ['Final contra a Team Zenith', 'No fim do Senior, corrija as vagas mais fracas em vez de olhar só o rank geral.'],
    ],
  },
  scenario_mnt: {
    title: 'Corridas da Twinkle Star Climax',
    intro: 'O Trackblazer termina numa sequência de três provas. O resultado da série conta, não só o da última corrida.',
    pictures: [
      raceShot('trackblazer', 'climax-race', 'Tela de uma corrida da Twinkle Star Climax.', 'A etapa final do Trackblazer tem três corridas e uma classificação própria.'),
    ],
    stages: [
      ['Primeira prova', 'Confira as condições da série e compre as skills que encaixam no percurso.'],
      ['Segunda e terceira provas', 'Olhe a classificação antes de cada etapa. Se guardou consumíveis de corrida, reserve-os para as provas que fazem diferença na série.'],
    ],
  },
};
