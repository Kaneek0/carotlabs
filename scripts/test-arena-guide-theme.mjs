import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

const url = process.argv.find((arg) => arg.startsWith('--url='))?.slice(6) || 'http://127.0.0.1:3000/';
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (process.platform === 'win32' && existsSync(edge) ? edge : undefined);
const browser = await chromium.launch({ headless: true, executablePath });

try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 950 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  // Fresh context only: never read or write the owner's browser inventory.
  await page.addInitScript(() => {
    const umas = ['uma_106101', 'uma_101001', 'uma_105101', 'uma_102701', 'uma_102401', 'uma_100601', 'uma_104101'];
    const cards = ['card_30028', 'card_30101', 'card_30134', 'card_30010', 'card_30137', 'card_30114', 'card_30020', 'card_30086', 'card_30017'];
    localStorage.setItem('umaoptima_theme', 'graphite');
    localStorage.setItem('umaoptima_owned_umas', JSON.stringify(umas.map((umaId) => ({ umaId, starUnlock: 4, potentialLevel: 5 }))));
    localStorage.setItem('umaoptima_owned_cards', JSON.stringify(cards.map((cardId) => ({ cardId, uncapLevel: 4, cardLevel: 50 }))));
    localStorage.setItem('umaoptima_owned_parents', JSON.stringify([{
      id: 'fixture_taiki', umaId: 'uma_101001', source: 'owned', blueStat: 'Power', blueStars: 3,
      pinkAptitude: 'Sprint', pinkStars: 3, uniqueStars: 3, whiteSparks: [{ name: 'Head-On', stars: 3 }], grandparents: [],
    }]));
  });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.getByRole('navigation').getByRole('button', { name: 'Team Trials', exact: true }).filter({ visible: true }).first().click({ timeout: 30000 });
  const teamStyle = page.getByTestId('arena-team-style-recommendation');
  await expect(teamStyle).toBeVisible();
  await expect(teamStyle.locator('button')).toHaveCount(0);
  await expect(page.getByTestId('arena-recommended-style')).toBeVisible({ timeout: 45000 });
  const recommendedBefore = await page.getByTestId('arena-recommended-style').innerText();
  const controls = page.getByTestId('arena-team-style-control');
  await expect(controls.locator('button')).toHaveCount(5);
  await expect(controls.getByRole('button', { name: 'Auto (Otimizado)' })).toHaveAttribute('aria-pressed', 'true');
  await controls.getByRole('button', { name: 'Front Runner', exact: true }).click();
  await expect(controls.getByRole('button', { name: 'Front Runner', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('umaoptima_arena_style_overrides') || '{}')).filter((x) => x === 'FrontRunner').length === 7);
  await expect(page.getByTestId('arena-recommended-style')).toHaveText(recommendedBefore, { timeout: 45000 });
  await controls.getByRole('button', { name: 'Auto (Otimizado)' }).click();
  await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('umaoptima_arena_style_overrides') || '{}')).length === 0);
  await expect(page.getByTestId('arena-recommended-style')).toHaveText(recommendedBefore, { timeout: 45000 });
  console.log('Manual team buttons and read-only tip remain independent.');

  await page.getByRole('button', { name: 'Otimizar Time', exact: true }).click({ timeout: 20000 });
  await page.getByTestId('arena-lineup-focus').waitFor({ timeout: 45000 });
  await expect(page.getByTestId('arena-lineup-focus').getByTestId('arena-team-style-recommendation')).toHaveCount(1);
  await expect(teamStyle.locator('button')).toHaveCount(0);
  await expect(page.getByTestId('arena-recommended-style')).toHaveText(recommendedBefore, { timeout: 45000 });
  await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('umaoptima_arena_style_overrides') || '{}')).length === 0);
  console.log('Read-only inventory style recommendation:', recommendedBefore);

  await page.getByRole('button', { name: /Abrir Ranking do seu invent/ }).click();
  await page.locator('.arena-inventory-rank-card button').filter({ hasText: 'King Halo' }).first().click();
  const guide = page.getByTestId('arena-selected-guide');
  await expect(guide).toBeVisible({ timeout: 30000 });
  // Reproduce the reported B-rank manual Pace Chaser selection.
  const pace = guide.getByRole('button', { name: /Pace Chaser B/ });
  await pace.click();
  await expect(pace).toHaveAttribute('aria-pressed', 'true');
  await expect(guide.getByRole('button', { name: 'Auto (Ideal)' })).toHaveAttribute('aria-pressed', 'false');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('umaoptima_arena_style_overrides') || '{}').uma_106101 === 'PaceChaser');
  await expect(controls.locator('button[aria-pressed=true]')).toHaveCount(0);
  await expect(teamStyle.locator('button')).toHaveCount(0);
  await expect(page.getByTestId('arena-recommended-style')).toHaveText(recommendedBefore, { timeout: 45000 });
  const closed = guide.locator('button[aria-label^="Abrir "]');
  while (await closed.count()) await closed.last().click();
  await expect(guide.locator('button[aria-label^="Recolher "]')).toHaveCount(7);
  await expect(guide.getByText('Sparks Azuis (Atributos)', { exact: true })).toBeVisible();
  await expect(guide.getByText('Sparks Rosas (Aptidão)', { exact: true })).toBeVisible();
  await expect(guide.getByText('EMPRÉSTIMO MLB', { exact: true })).toBeVisible();
  await expect(guide.getByText('Meta da comunidade · Top 100 Global', { exact: true })).toBeVisible();
  await expect(guide.getByText('Uso observado: 90/126 (71,4%)', { exact: true }).first()).toBeVisible();
  await expect(guide.getByText(/RUN! RUIN! LAUNCHER!/).first()).toBeVisible();
  await expect(guide.getByText('Outros Parents usados no meta', { exact: true })).toBeVisible();
  console.log('Parent meta: Sprint/Pace Chaser, Summer Gold Ship 90/126 (71,4%), alternatives visible.');


  for (const theme of ['tracen', 'midnight', 'obsidian', 'abyss', 'graphite']) {
    await page.evaluate((mode) => {
      localStorage.setItem('umaoptima_theme', mode);
      window.dispatchEvent(new Event('carotlabs-theme-sync'));
    }, theme);
    await page.waitForFunction((mode) => document.documentElement.dataset.theme === mode, theme);
    // Theme and selection transitions can still be settling after the dataset update.
    await page.waitForTimeout(300);
    const result = await guide.evaluate((el) => {
      const swatch = document.createElement('span');
      swatch.style.backgroundColor = 'var(--theme-accent-bg)';
      swatch.style.color = 'var(--theme-accent)';
      el.append(swatch);
      const expected = [getComputedStyle(swatch).color, getComputedStyle(swatch).backgroundColor];
      swatch.remove();
      const selected = [...el.querySelectorAll('button[data-theme-selected="true"]')];
      const correct = selected.every((button) => {
        const style = getComputedStyle(button);
        return style.color === expected[0] && style.backgroundColor === expected[1];
      });
      // Semantic chips are allowed; large category-colored panels are not.
      const raw = [...el.querySelectorAll('div')].filter((node) => {
        const rect = node.getBoundingClientRect();
        return /\bbg-(turf|sakura|sky|gold|stat-group)-bg\b/.test(node.className) &&
          rect.height > 50 && rect.width > 100;
      }).map((node) => node.textContent.slice(0, 60));
      return { correct, selectedCount: selected.length, raw, skillCards: el.querySelectorAll('.build-skill-card').length };
    });
    expect(result.correct).toBe(true);
    expect(result.selectedCount).toBeGreaterThan(0);
    expect(result.raw).toEqual([]);
    expect(result.skillCards).toBeGreaterThan(0);
    console.log(theme, '7 drawers, theme-matched selections and neutral panels');
  }

  const capture = process.argv.find((arg) => arg.startsWith('--capture='))?.slice(10);
  if (capture) {
    const heading = guide.getByRole('button', { name: /^Recolher Quais Parents Utilizar/ });
    const section = heading.locator('xpath=../../..');
    await section.screenshot({ path: capture, timeout: 20000, style: 'header { visibility:hidden !important; }' });
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const size = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth,
    }));
    expect(size.scroll).toBeLessThanOrEqual(size.client + 1);
  }
  expect(errors).toEqual([]);
  console.log('Arena guide: five themes, four viewport sizes, no page errors.');
} finally {
  await browser.close();
}
