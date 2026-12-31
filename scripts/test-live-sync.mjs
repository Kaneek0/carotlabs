import { chromium, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (process.platform === 'win32' && existsSync(edge) ? edge : undefined);
const url = process.argv.find(arg => arg.startsWith('--url='))?.slice(6) || 'http://127.0.0.1:3000/';
const browser = await chromium.launch({ headless: true, executablePath: exe });

try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.addInitScript(() => {
    localStorage.setItem('umaoptima_theme', 'graphite');
    if (!localStorage.getItem('umaoptima_owned_umas')) localStorage.setItem('umaoptima_owned_umas', JSON.stringify([{ umaId: 'uma_100201', starUnlock: 4, potentialLevel: 5 }]));
    if (!localStorage.getItem('umaoptima_owned_cards')) localStorage.setItem('umaoptima_owned_cards', JSON.stringify([{ cardId: 'card_30028', uncapLevel: 4, cardLevel: 50 }]));
    if (!localStorage.getItem('umaoptima_owned_parents')) localStorage.setItem('umaoptima_owned_parents', '[]');
    // Detect any real page navigation; changes inside the app must preserve this marker.
    window.__syncPageMarker = Math.random();
  });
  const bundledSkills = JSON.parse(readFileSync(new URL('../src/data/skill_meta.json', import.meta.url), 'utf8'));
  const rawSkills = Object.values(bundledSkills.byId).map((skill) => ({
    id: Number(skill.id), name_en: skill.name, rarity: skill.rarityRaw,
    cost: skill.cost, condition_groups: [{ condition: skill.condition.raw || '', precondition: skill.condition.groups?.[0]?.precondition || '', effects: skill.effects,
      base_time: skill.duration === -1 ? -1 : (skill.duration || 0) * 10000 }],
  }));
  let revision = 1;
  let offline = false;
  let requests = 0, manifestChecks = 0;
  let releaseInitial;
  const initialGate = new Promise(resolve => { releaseInitial = resolve; });
  let holdInitial = true;
  await page.route('**/data/runtime/manifest.json', async route => {
    manifestChecks += 1;
    return offline ? route.fulfill({status:503, body:'{}'}) : route.continue();
  });
  const uma = (id, name) => ({
    UmaId: id, UmaName: name, UmaNickname: 'Synthetic sync fixture', UmaImage: '/img/u.png',
    UmaServer: 'global', UmaBaseStars: 3,
    UmaAptitudes: {
      Surface: { Turf: 'A', Dirt: 'G' },
      Distance: { Short: 'A', Mile: 'A', Medium: 'A', Long: 'B' },
      Strategy: { Front: 'A', Pace: 'A', Late: 'B', End: 'C' },
    },
    UmaStatBonuses: { Speed: 20, Stamina: 0, Power: 10, Guts: 0, Wit: 0 },
  });
  const card = (id, name) => ({
    SupportId: id, SupportName: name, SupportImage: '/img/c.png', SupportType: 'Speed',
    SupportRarity: 'SSR', SupportServer: 'global', SupportHints: [],
    SupportEffects: [{ id: 1, values: Array(11).fill(revision === 1 ? 15 : 40) }],
  });
  // All sync endpoints are mocked, including failure. No requests use the owner's inventory.
  const sources = ['https://uma.moe/api/ver', '**/UmaTools/main/public/assets/uma_data.json',
    '**/UmaTools/main/public/assets/support_hints.json', '**/UmaTools/main/public/assets/skills_all.json', '**/umamusumedb/main/public/data/supportCards.json',
    '**/umamusumedb/main/public/data/characters.json'];
  for (const source of sources) {
    await page.route(source, async route => {
      requests += 1;
      if (holdInitial) await initialGate;
      const path = route.request().url();
      if (offline) return route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
      const tag = ({1:'Alpha',2:'Beta',3:'Gamma'})[revision];
      let json = [];
      if (path.includes('/api/ver')) json = { app_version: '9.' + revision + '.0', resource_version: String(revision) };
      if (path.includes('uma_data.json')) json = [uma(100201, 'Sync Uma ' + tag), uma(888001, 'Nova Uma ' + tag)];
      if (path.includes('skills_all.json')) json = rawSkills;
      if (path.includes('support_hints.json')) json = [card(30028, 'Sync Card ' + tag + ' (SSR)'), card(888002, 'Nova Card ' + tag + ' (SSR)')];
      if (path.includes('supportCards.json')) json = [{support_id:30028,title_en:'Fixture title'}];
      if (path.includes('characters.json')) json = [{card_id:100201,innate_skills:['Groundwork'],unique_skill:{name_en:'Fixture unique'}}];
      return route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
    });
  }
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const nav = name => page.getByRole('navigation').getByRole('button', { name, exact: true }).filter({ visible: true }).first();
  const info = () => page.getByRole('button', { name: 'Informações, Banco e Fontes' }).click();
  const marker = await page.evaluate(() => window.__syncPageMarker);
  const baseline = () => page.evaluate(() => ['umaoptima_owned_umas','umaoptima_owned_cards','umaoptima_owned_parents'].map(key=>JSON.parse(localStorage.getItem(key))));
  await nav('Inventário').click();
  await expect(page.getByText('Silence Suzuka', { exact: true }).first()).toBeVisible({ timeout: 20000 });
  // Import a custom support while automatic requests are pending. The eventual
  // remote snapshot must include the custom item and its owned instance.
  await expect.poll(()=>requests).toBeGreaterThan(0);
  const bundled = JSON.parse(readFileSync(new URL('../src/data/game_master.json', import.meta.url), 'utf8'));
  const importedCard = {...bundled.supportCards.find(c=>c.id==='card_30028'), id:'card_custom_sync_fixture', name:'Sync Custom Card'};
  await page.getByRole('button',{name:'Importar',exact:true}).click();
  let importModal=page.getByRole('dialog');
  await importModal.locator('textarea').fill(JSON.stringify({
    schemaVersion:1, custom_cards:[importedCard], owned_cards:[{cardId:importedCard.id,uncapLevel:2,cardLevel:40}],
  }));
  await importModal.getByRole('button',{name:'Confirmar Importação',exact:true}).click();
  await expect(page.getByText('Sync Custom Card',{exact:true}).first()).toBeVisible();
  const ownedBefore = await baseline();
  // Warm the persistent worker before replacing catalog content.
  await nav('Team Trials').click();
  await page.getByTestId('arena-lineup-focus').waitFor({ timeout: 45000 });
  const openRanking = async () => {
    const open = page.getByRole('button', { name: /Abrir Ranking do seu invent/ });
    if (await open.isVisible()) await open.click();
  };

  for (const tag of ['Alpha', 'Beta']) {
    revision = tag === 'Alpha' ? 1 : 2;
    await info();
    if (tag === 'Alpha') {
      holdInitial=false; releaseInitial();
      await expect(page.getByTestId('auto-sync-status')).toContainText(/Verificação automática concluída/, {timeout:20000});
      await expect(page.getByText(/Todas as abas atualizadas/)).toHaveCount(0);
    } else {
      await page.getByRole('button', { name: 'Sincronizar Banco', exact: true }).click();
      await expect(page.getByText(/Todas as abas atualizadas/)).toBeVisible();
    }
    await expect(page.getByText('v9.' + revision + '.0', { exact: true })).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('sync-coverage')).toContainText('fonte online consultada');
    await expect(page.getByTestId('sync-coverage')).toContainText('versão publicada conferida');
    await nav('Inventário').click();
    const openUma = page.getByRole('button', { name: 'Abrir bandeja de Umas' });
    if (await openUma.isVisible()) await openUma.click();
    await expect(page.getByText('Sync Uma ' + tag, { exact: true }).first()).toBeVisible();
    const openCards = page.getByRole('button', { name: 'Abrir bandeja de Cartas' });
    if (await openCards.isVisible()) await openCards.click();
    await expect(page.getByText('Sync Card ' + tag + ' (SSR)', { exact: true }).first()).toBeVisible();

    // New entries appear in the add modal even if the later sync keeps the same total.
    await page.getByRole('button', { name: 'Adicionar Umas', exact: true }).click();
    let modal = page.getByRole('dialog');
    await modal.locator('input[placeholder]').first().fill('Nova Uma ' + tag);
    await expect(modal.getByText('Nova Uma ' + tag, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Fechar modal de cadastro' }).click();
    await page.getByRole('button', { name: 'Adicionar Cartas', exact: true }).click();
    modal = page.getByRole('dialog');
    await modal.locator('input[placeholder]').first().fill('Nova Card ' + tag);
    await expect(modal.getByText('Nova Card ' + tag + ' (SSR)', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Fechar modal de cadastro' }).click();

    await nav('Simulador').click();
    await expect(page.getByText('Sync Uma ' + tag, { exact: true }).first()).toBeVisible({ timeout: 20000 });
    await nav('Team Trials').click();
    await page.getByTestId('arena-lineup-focus').waitFor({ timeout: 45000 });
    await openRanking();
    await expect(page.locator('.arena-inventory-rank-card').getByText('Sync Uma ' + tag, { exact: true }).first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByTestId('arena-recommended-style')).toBeVisible({ timeout: 30000 });

    // The remaining app tabs use the same published repository. Navigate
    // through them to catch crashes; guides are editorial and events are versioned data.
    for (const name of ['Guias', 'Cenários', 'Champions Meeting']) {
      await nav(name).click();
      await expect(nav(name)).toHaveAttribute('aria-current', 'page');
    }
    expect(await page.evaluate(() => window.__syncPageMarker)).toBe(marker);
    expect(await baseline()).toEqual(ownedBefore);
    console.log(tag, 'sync: Info, inventory/add modals, simulator, worker and remaining tabs; same page and inventory preserved');
  }

  offline = true;
  await info();
  await page.getByRole('button', { name: 'Sincronizar Banco', exact: true }).click();
  await expect(page.getByText(/Mantendo a base de dados local/)).toBeVisible({ timeout: 20000 });
  await expect(page.getByText('v9.2.0', { exact: true })).toBeVisible();
  await nav('Inventário').click();
  await expect(page.getByText('Sync Uma Beta', { exact: true }).first()).toBeVisible();
  expect(await page.evaluate(() => window.__syncPageMarker)).toBe(marker);
  expect(await baseline()).toEqual(ownedBefore);
  expect(errors).toEqual([]);
  console.log('Offline failure kept the last successful catalog and user inventory.');
  offline=false;revision=3;
  const beforeRetry=requests;
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await expect(page.getByText('Sync Uma Gamma',{exact:true}).first()).toBeVisible({timeout:20000});
  expect(requests).toBeGreaterThan(beforeRetry);
  expect(await baseline()).toEqual(ownedBefore);
  expect(await page.evaluate(()=>window.__syncPageMarker)).toBe(marker);
  console.log('Reconnect retried sources without clicking or reloading.');
  // A subsequent visit must still check the small manifest but reuse the
  // recently verified heavy catalogue and skills sources.
  const warmRequests=requests,warmChecks=manifestChecks;
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.getByText('Sync Uma Gamma',{exact:true}).first()).toBeVisible({timeout:20000});
  await info();
  await expect(page.getByTestId('auto-sync-status')).toContainText(/Verificação automática concluída/,{timeout:20000});
  await expect.poll(()=>manifestChecks).toBeGreaterThan(warmChecks);
  expect(requests).toBe(warmRequests);
  expect(await baseline()).toEqual(ownedBefore);
  expect(errors).toEqual([]);
  console.log('Warm visit checked manifest only; imported custom item and owner fixture persisted.');
} finally {
  await browser.close();
}
