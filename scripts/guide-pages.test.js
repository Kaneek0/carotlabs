import { describe, expect, it } from 'vitest';
import { guidePages } from './guide-pages.mjs';

describe('páginas públicas de guias', () => {
  it('gera HTML independente, com navegação e sitemap correspondentes', () => {
    const files = new Map();
    const plugin = guidePages();
    plugin.generateBundle.call({ emitFile: ({ fileName, source }) => files.set(fileName, source) });
    const origin = 'https://kaneek0.github.io/carotlabs/';
    const doc = (html, mime = 'text/html') => new DOMParser().parseFromString(html, mime);
    const locations = [...doc(files.get('sitemap.xml'), 'text/xml').querySelectorAll('loc')].map((entry) => entry.textContent);
    const paths = ['guias/como-jogar/', 'guias/como-montar-decks/', 'guias/grandmasters/', 'guias/champions-meeting/'];
    expect(locations).toEqual([origin, ...paths.map((path) => origin + path)]);
    const home = doc(plugin.transformIndexHtml()[0].children);
    expect([...home.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual(paths.map((path) => './' + path));
    const titles = new Set();
    for (const path of paths) {
      const html = doc(files.get(path + 'index.html'));
      expect(html.documentElement.lang).toBe('pt-BR');
      expect(html.querySelector('link[rel=canonical]').getAttribute('href')).toBe(origin + path);
      expect(html.querySelectorAll('article h1')).toHaveLength(1);
      expect(html.querySelectorAll('article h2').length).toBeGreaterThanOrEqual(4);
      expect(html.querySelectorAll('article img[alt]').length).toBeGreaterThanOrEqual(2);
      expect(html.querySelector('script')).toBeNull();
      expect(new URL(html.querySelector('.cta').getAttribute('href'), origin + path).href).toBe(origin + '?tab=simulador');
      titles.add(html.title);
    }
    expect(titles.size).toBe(paths.length);
  });
});
