import raceCatalog from '../src/data/umalatorGlobalRace.json' with { type: 'json' };
import { FIRST_CAREER, PLAY_CHAPTERS } from '../src/data/howToPlayGuide.js';
import { DECK_DISTANCES, DECK_TYPES, DECK_RECIPES, DISTANCE_DECK_TIPS, CARD_STATS, DECK_EXAMPLES } from '../src/data/deckBuildingPlaybook.js';
import { PLAY_IMAGES, DECK_IMAGES } from '../src/data/gameGuideImages.js';
import { SCENARIO_GUIDES_BY_ID, grandmastersFragmentPath, grandmastersGoddessPath } from '../src/data/scenarioGuidesData.js';

import { CM_TITLE, CM_INTRO, CM_SECTIONS, CM_IMAGES, CM_SOURCES } from '../src/data/championsMeetingGuide.js';

const site = 'https://kaneek0.github.io/carotlabs/';
const e = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const p = (value) => '<p>' + e(value) + '</p>';
const section = (title, body) => '<section><h2>' + e(title) + '</h2>' + body + '</section>';
const sub = (title) => '<h3>' + e(title) + '</h3>';
const list = (items, tag = 'ul') => '<' + tag + '>' + items.map((item) => '<li>' + e(item) + '</li>').join('') + '</' + tag + '>';
const terms = (entries) => '<dl>' + entries.map(([name, note]) => '<dt>' + e(name) + '</dt><dd>' + e(note) + '</dd>').join('') + '</dl>';
const figures = (images, includeCredit = true) => '<div class="figures">' + images.map(({title, url, alt, note}, i) =>
  '<figure><a href="' + e(url) + '"><img loading="lazy" decoding="async" src="' + e(url) + '" alt="' + e(alt) +
  '"></a><figcaption><strong>' + e(title || 'Captura ' + (i + 1)) + '.</strong> ' + e(note) + '</figcaption></figure>').join('') +
  '</div>' + (includeCredit ? '<p class="muted">Capturas do jogo © Cygames, via <a href="https://gametora.com/umamusume">GameTora</a>.</p>' : '');
const gm = SCENARIO_GUIDES_BY_ID.scenario_grandmasters;

const fragmentTable = ({ types, colors }) => '<table class="fragment-table" aria-label="Tipos de fragmento por cor"><thead><tr><th scope="col">Tipo</th>' +
  colors.map(([color]) => '<th scope="col">' + e(color) + '</th>').join('') + '</tr></thead><tbody>' +
  types.map(([label, kind, note]) => '<tr><th scope="row">' + e(label) + '<small>' + e(note) + '</small></th>' +
    colors.map(([color, , key]) => '<td><img width="96" height="96" loading="lazy" decoding="async" src="../../' +
      e(grandmastersFragmentPath(key, kind)) + '" alt="' + e(label + ' · ' + color) + '"></td>').join('') + '</tr>').join('') + '</tbody></table>';


const goddessCards = ({ goddesses }) => '<div class="goddess-cards">' +
  goddesses.map(({ name, color, portrait, icon, effect, when }) =>
    '<article><h4><img width="64" height="64" alt="" loading="lazy" src="../../' +
    e(grandmastersGoddessPath(icon)) + '">' + e(name) + '</h4><p>' + e('Sabedoria ' + color.toLowerCase()) +
    '</p><img class="goddess-portrait" width="511" height="900" alt="' + e('Arte de ' + name) +
    '" loading="lazy" src="../../' + e(grandmastersGoddessPath(portrait)) + '">' + p(effect) +
    '<p><strong>Quando usar:</strong> ' + e(when) + '</p></article>').join('') +
  '</div>';

const visualFocus = (shot) => section(shot.title,
  '<figure><a href="' + e(shot.url) + '"><img loading="lazy" decoding="async" src="../../' + e(shot.localPath) +
  '" alt="' + e(shot.alt) + '"></a><figcaption>' + e(shot.note) + ' ' + e(shot.edition) +
  '</figcaption></figure>' +
  terms([['Onde olhar', shot.look], ['Como decidir', shot.decision], ['Evite este erro', shot.avoid]]));

const specialRaces = ({ title, intro, pictures, stages }) => section(title, p(intro) +
  '<div class="figures">' + pictures.map((shot) => '<figure><img loading="lazy" decoding="async" src="../../' + e(shot.localPath) +
    '" alt="' + e(shot.alt) + '"><figcaption>' + e(shot.note) + ' ' + e(shot.edition) + '</figcaption></figure>').join('') + '</div>' + terms(stages));

const rewardIconByName = new Map(Object.values(raceCatalog.skills).map(([, name, , , icon]) => [name, icon]));
const rewards = (entries) => '<dl>' + entries.map(({ name, desc, condition, skillNames }) => {
  const icons = (skillNames || [name]).flatMap((skill) => {
    const icon = rewardIconByName.get(skill);
    return icon ? ['<span><img width="24" height="24" loading="lazy" alt="" src="../../vendor/umalator/skill-icons/utx_ico_skill_' +
      e(icon) + '.png">' + e(skill) + '</span>'] : [];
  });
  return '<dt>' + e(name) + '</dt><dd>' + (icons.length ? '<div class="guide-reward-icons">' + icons.join('') + '</div>' : '') +
    e(desc + ' ' + condition) + '</dd>';
}).join('') + '</dl>';

const pages = [
  {
    path: 'guias/como-jogar/',
    title: 'Como jogar Umamusume: Pretty Derby em português',
    description: 'Comece em Umamusume Global com Sakura Bakushin O: veja como montar sua primeira equipe, escolher treinos e comprar skills no URA Finale.',
    topic: 'Primeiros passos',
    linkLabel: 'Como Jogar',
    body: () => section('Primeira carreira: Sakura Bakushin O no URA Finale',
      '<ol>' + FIRST_CAREER.map(([title, note]) => '<li><strong>' + e(title) + '</strong>' + p(note) + '</li>').join('') + '</ol>') +
      PLAY_CHAPTERS.map(({title, subtitle, sections}) => section(title, p(subtitle) + terms(sections))).join('') +
      section('Telas da carreira', figures(PLAY_IMAGES)),
  },
  {
    path: 'guias/como-montar-decks/',
    title: 'Como montar um deck de suporte em Umamusume Global',
    description: 'Aprenda a escolher seis cartas de suporte por cenário e distância, comparar nível e Uncap e usar a vaga de empréstimo.',
    topic: 'Decks de suporte',
    linkLabel: 'Como Montar Decks',
    body: () => section('Monte o deck para a corrida que você quer', terms(DECK_DISTANCES.map((key) => [key, DISTANCE_DECK_TIPS[key]]))) +
      section('Exemplos de seis cartas por cenário',
        p('Use como ponto de partida, não como ranking. As quantidades mudam conforme o inventário, a aptidão e as skills que faltam.') +
        DECK_RECIPES.map(({name, link, counts, note}) => sub(name) +
          terms(DECK_DISTANCES.map((distance, i) => [distance, counts[i].map((n, j) => n ? n + ' ' + (DECK_TYPES[j] === 'Link' ? link || 'Link' : DECK_TYPES[j]) : '').filter(Boolean).join(' + ')])) + p(note)).join('')) +
      section('O que comparar nas cartas', terms(CARD_STATS)) +
      section('Quando usar o empréstimo', terms(DECK_EXAMPLES.map(({title, text}) => [title, text]))) +
      section('Onde ver os bônus e Hints no jogo', figures(DECK_IMAGES)),
  },
  {
    path: 'guias/grandmasters/',
    title: 'Guia de Grandmasters no Umamusume Global',
    description: 'Entenda os fragmentos, as sabedorias das três deusas e quando ativar cada cor. Veja o plano de Junior a Final, decks e skills do cenário.',
    topic: 'Cenários · Legacies Immortal',
    linkLabel: 'Grandmasters',
    body: () => visualFocus(gm.visualFocus) + section('Como funciona o cenário', p(gm.summary) + p(gm.loop) +
      gm.mechanics.map((entry) => sub(entry.title) + (entry.goddesses ? goddessCards(entry) : list(entry.bullets))).join('')) +
      section(gm.fragmentGuide.title, p(gm.fragmentGuide.intro) +
        fragmentTable(gm.fragmentGuide) +
        terms(gm.fragmentGuide.colors.map(([color, goddess]) => [color, goddess])) +
        p(gm.fragmentGuide.example) + '<p><a href="' + e(gm.fragmentGuide.source) + '">Sobre o cenário na Cygames (JP)</a></p>') +
      section('Decisões ilustradas', gm.illustratedDecisions.map((shot) => sub(shot.title) +
        '<figure><a href="' + e(shot.url) + '"><img loading="lazy" decoding="async" src="../../' + e(shot.localPath) +
        '" alt="' + e(shot.alt) + '"></a><figcaption>' + e(shot.edition) + '</figcaption></figure>' +
        terms([['Onde olhar', shot.look], ['O que fazer', shot.action], ['Antes de confirmar', shot.tip]])).join('')) +
      specialRaces(gm.specialRaces) +
      section('Prioridades de Junior a Final', gm.timeline.map(({phase, goal, details}) => sub(phase) + p(goal) + list(details)).join('')) +
      section('Decks por distância e carta Link', terms(gm.deckAdvice.map(({label, ratio, note}) => [label, ratio + '. ' + note])) + p(gm.linkCardNote)) +
      section('Skills exclusivas do cenário', rewards(gm.exclusiveSkills)) +
      section('Spark de cenário: ' + gm.scenarioSpark.name,
        p('Se ativar na herança, pode aumentar ' + gm.scenarioSpark.stats.join(' e ') + '. Não é garantido.') +
        '<figure><img loading="lazy" decoding="async" src="../../' + e(gm.scenarioSpark.image.localPath) + '" alt="' +
        e(gm.scenarioSpark.image.alt) + '"><figcaption>' + e(gm.scenarioSpark.image.edition) + '</figcaption></figure>') +
      section('Erros comuns', list(gm.commonMistakes)) +
      (gm.images?.length ? section('Como a árvore aparece no jogo', figures(gm.images, false)) : '') +
      '<p><a href="../../?tab=informacoes#fontes-metadados">Sites, fontes e créditos em Informações</a></p>',
  },
  {
    path: 'guias/champions-meeting/',
    title: CM_TITLE,
    description: 'Aprenda como escolher a liga, montar um trio, planejar atributos e skills e disputar as rodadas do Champions Meeting no Umamusume Global.',
    topic: 'PvP Global',
    linkLabel: 'Champions Meeting',
    body: () => p(CM_INTRO) + CM_SECTIONS.map(({ title, entries }) => section(title, terms(entries))).join('') +
      section('Estratégia e skills dentro do jogo', p('Capturas da Career para referência, não da tela do evento.') + figures(CM_IMAGES)) +
      section('Fontes e avisos da edição', '<ul>' + CM_SOURCES.map(({ label, url }) =>
        '<li><a href="' + e(url) + '">' + e(label) + '</a></li>').join('') + '</ul>'),
  },
];

const links = (base, exclude) => pages.filter((page) => page.path !== exclude)
  .map(({path, linkLabel}) => '<a href="' + base + path + '">' + e(linkLabel) + '</a>').join(' ');

function renderPage(page) {
  const title = page.title + ' | CarotLabs';
  const canonical = site + page.path;
  const root = '../../';
  return '<!doctype html>\n<html lang="pt-BR"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>' + e(title) + '</title><meta name="description" content="' + e(page.description) + '">' +
    '<link rel="canonical" href="' + canonical + '">' +
    '<meta property="og:type" content="article"><meta property="og:locale" content="pt_BR">' +
    '<meta property="og:site_name" content="CarotLabs"><meta property="og:title" content="' + e(title) + '">' +
    '<meta property="og:description" content="' + e(page.description) + '"><meta property="og:url" content="' + canonical + '">' +
    '<link rel="icon" href="' + root + 'assets/carotlabs-carrot.png"><link rel="stylesheet" href="' + root + 'guide-pages.css"></head><body>' +
    '<header><a class="brand" href="' + root + '"><img width="28" height="28" alt="" src="' + root + 'assets/carotlabs-carrot.png">CarotLabs</a>' +
    '<a href="' + root + '?tab=simulador">Abrir Simulador</a></header>' +
    '<main id="conteudo"><article><div class="hero"><p class="eyebrow">' + e(page.topic) + ' · Umamusume Global</p>' +
    '<h1>' + e(page.title) + '</h1>' + p(page.description) + '<a class="cta" href="' + root + '?tab=simulador">Testar uma build no Simulador</a></div>' +
    page.body() + '</article><nav aria-label="Outros guias"><h2>Continue com outro guia</h2>' + links(root, page.path) +
    '</nav></main><footer>CarotLabs é um projeto de fãs, sem afiliação com a Cygames.</footer></body></html>\n';
}
function sitemap() {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    ['', ...pages.map((page) => page.path)].map((path) => '  <url><loc>' + site + path + '</loc></url>\n').join('') + '</urlset>\n';
}

export function guidePages() {
  return {
    name: 'carotlabs-guide-pages',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url || '/').split('?')[0].replace(/^\//, '');
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        const directory = pages.find((item) => item.path === path + '/');
        if (directory) {
          res.writeHead(308, { Location: './' + path.split('/').at(-1) + '/' });
          res.end();
          return;
        }
        const page = pages.find((item) => item.path === path || item.path + 'index.html' === path);
        const payload = page ? renderPage(page) : path === 'sitemap.xml' ? sitemap() : null;
        if (!payload) return next();
        res.setHeader('Content-Type', page ? 'text/html; charset=utf-8' : 'application/xml; charset=utf-8');
        res.end(req.method === 'HEAD' ? undefined : payload);
      });
    },
    transformIndexHtml() {
      return [{
        tag: 'nav', attrs: { class: 'public-guide-links', 'aria-label': 'Guias públicos do CarotLabs' },
        children: '<span>Guias em português</span> ' + links('./'), injectTo: 'body',
      }];
    },
    generateBundle() {
      for (const page of pages) {
        this.emitFile({ type: 'asset', fileName: page.path + 'index.html', source: renderPage(page) });
      }
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() });
    },
  };
}
