import { FIRST_CAREER, PLAY_CHAPTERS } from '../src/data/howToPlayGuide.js';
import { DECK_DISTANCES, DECK_TYPES, DECK_RECIPES, DISTANCE_DECK_TIPS, CARD_STATS, DECK_EXAMPLES } from '../src/data/deckBuildingPlaybook.js';
import { PLAY_IMAGES, DECK_IMAGES } from '../src/data/gameGuideImages.js';
import { SCENARIO_GUIDES_BY_ID } from '../src/data/scenarioGuidesData.js';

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
const figures = (images) => '<div class="figures">' + images.map(({title, url, alt, note}, i) =>
  '<figure><a href="' + e(url) + '"><img loading="lazy" decoding="async" src="' + e(url) + '" alt="' + e(alt) +
  '"></a><figcaption><strong>' + e(title || 'Captura ' + (i + 1)) + '.</strong> ' + e(note) + '</figcaption></figure>').join('') +
  '</div><p class="muted">Capturas do jogo © Cygames, via <a href="https://gametora.com/umamusume">GameTora</a>.</p>';
const gm = SCENARIO_GUIDES_BY_ID.scenario_grandmasters;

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
    description: 'Entenda os fragmentos, as três Divine Wisdoms e quando ativar cada cor. Veja o plano de Junior a Final, decks e skills do cenário.',
    topic: 'Cenários · Legacies Immortal',
    linkLabel: 'Grandmasters',
    body: () => section('Como funciona o cenário', p(gm.summary) + p(gm.loop) +
      gm.mechanics.map(({title, bullets}) => sub(title) + list(bullets)).join('')) +
      section('Prioridades de Junior a Final', gm.timeline.map(({phase, goal, details}) => sub(phase) + p(goal) + list(details)).join('')) +
      section('Decks por distância e carta Link', terms(gm.deckAdvice.map(({label, ratio, note}) => [label, ratio + '. ' + note])) + p(gm.linkCardNote)) +
      section('Skills exclusivas do cenário', terms(gm.exclusiveSkills.map(({name, desc, condition}) => [name, desc + ' ' + condition]))) +
      section('Erros comuns', list(gm.commonMistakes)) +
      (gm.images?.length ? section('Como a árvore aparece no jogo', figures(gm.images)) : ''),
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
