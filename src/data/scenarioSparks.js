const HUB = 'https://mihonostudios.com';

function spark(slug, name, stats, previousName = name) {
  const path = `scenario-sparks/${slug}.webp`;
  return {
    name, stats, previousName, path,
    image: {
      url: `${HUB}/img/scenarios/${slug}/scenario-spark.webp`,
      localPath: `assets/guide/${path}`,
      alt: `Spark de cenário: ${name}.`,
      note: 'Exemplo de como o Spark aparece na ficha de herança.',
      edition: 'Versão japonesa',
      sourceName: 'Uma Musume Hub',
      sourceUrl: `${HUB}/pt-br/scenarios/${slug}`,
    },
  };
}

function withGlobalCapture(entry, file, imageUrl, sourceName, sourceUrl) {
  const path = `scenario-sparks/${file}`;
  return {
    ...entry, path,
    image: {
      ...entry.image,
      localPath: `assets/guide/${path}`,
      url: imageUrl,
      note: 'Recorte da aba Inspiration, na seção Sparks.',
      edition: 'Versão Global',
      sourceName,
      sourceUrl,
    },
  };
}

export const SCENARIO_SPARKS = {
  scenario_ura: withGlobalCapture(
    spark('ura-finale', 'URA Finale', ['Speed', 'Stamina']),
    'ura-finale-global.png',
    'https://i.imgur.com/J9uXe3P.png',
    'ResetEra',
    'https://www.resetera.com/threads/umamusume-pretty-derby-ot-horse-girls-neighing-their-way-around-the-world.1227732/page-85',
  ),
  scenario_unity_cup: withGlobalCapture(
    spark('unity-cup', 'Unity Cup', ['Power', 'Wit']),
    'unity-cup-global.png',
    'https://i.redd.it/qk38uruvx2ch1.png',
    'r/UmamusumeGame',
    'https://www.reddit.com/r/UmamusumeGame/comments/1ur7dz2/arguably_my_best_parent_uma/',
  ),
  scenario_mnt: withGlobalCapture(
    spark('trackblazer', 'TS Climax Scenario', ['Stamina', 'Guts'], 'Trackblazer — recompensa de herança'),
    'trackblazer-global.png',
    null,
    'Captura fornecida para o guia',
    null,
  ),
  scenario_grand_live: withGlobalCapture(
    spark('grand-concert', 'Our Grand Concert', ['Speed', 'Guts'], 'Grand Live Scenario'),
    'grand-concert-global.png',
    null,
    'Captura fornecida para o guia',
    null,
  ),
  scenario_grandmasters: withGlobalCapture(
    spark('grandmasters', 'Grandmasters', ['Speed', 'Power']),
    'grandmasters-global.png',
    null,
    'Captura fornecida para o guia',
    null,
  ),
};
