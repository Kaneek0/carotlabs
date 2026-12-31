import { chromium,expect } from '@playwright/test';
import { existsSync } from 'node:fs';
const url=process.argv.find(a=>a.startsWith('--url='))?.slice(6)||'http://127.0.0.1:4194';
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser=await chromium.launch({headless:true,...(existsSync(edge)?{executablePath:edge}:{})});
try {
  for(const width of [360,390,768,1024,1280]) {
    const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/data/runtime/manifest.json',route=>route.continue());
    // Keep known date and time independent from test execution date.
    await page.clock.setFixedTime(new Date('2026-12-31T07:05:00Z'));
    await page.goto(url+'/?tab=calendario',{waitUntil:'domcontentloaded'});
    const panel=page.getByTestId('global-timeline');await expect(panel).toBeVisible({timeout:20000});
    await expect(panel.getByText('Calendário Global',{exact:true})).toBeVisible();
    await panel.getByRole('combobox',{name:'Tipo de evento'}).selectOption('banner');
    await panel.getByRole('combobox',{name:'Confirmação'}).selectOption('estimated');
    await expect(panel.locator('[data-status=estimated]').first()).toBeVisible();
    expect(await panel.locator('[data-status=confirmed]').count()).toBe(0);
    await expect(panel.getByRole('group',{name:'Período do calendário'}).getByRole('button')).toHaveCount(3);
    await expect(panel.getByRole('combobox',{name:'Tipo de evento'})).toBeVisible();
    await expect(panel.getByRole('combobox',{name:'Confirmação'})).toBeVisible();
    const firstArt=panel.getByTestId('timeline-artwork').first();
    await expect(firstArt.locator('figcaption')).toHaveCount(0);
    await expect(firstArt.locator('img')).toHaveAttribute('alt',/Arte ilustrativa/);
    await expect(panel.getByTestId('free-scout-info').first()).toBeVisible();
    await expect.poll(()=>firstArt.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0),{timeout:15000}).toBe(true);

    if(width===1280){
      const search=panel.getByRole('textbox',{name:'Buscar no calendário'});
      await search.fill('Mihono Bourbon');
      await expect(panel.getByTestId('free-scout-info').filter({hasText:'80 tiros grátis'}).first()).toBeVisible();
      await search.fill('El Condor Pasa');
      await expect(panel.getByTestId('free-scout-info').filter({hasText:'100 tiros grátis'}).first()).toBeVisible();
      await search.fill('Nice Nature');
      await panel.getByRole('group',{name:'Período do calendário'}).getByRole('button',{name:/Agora/}).click();
      await panel.getByRole('combobox',{name:'Confirmação'}).selectOption('confirmed');
      await expect(panel.getByTestId('free-scout-info').filter({hasText:'Tiros grátis encerrados'}).first()).toBeVisible();
      await search.fill('');
      await panel.getByRole('group',{name:'Período do calendário'}).getByRole('button',{name:/Próximos/}).click();
    }
    await panel.getByRole('combobox',{name:'Tipo de evento'}).selectOption('champions_meeting');
    await panel.getByRole('combobox',{name:'Confirmação'}).selectOption('confirmed');
    await expect(panel.locator('[data-status=confirmed]').first()).toContainText('Aries Cup');
    await panel.getByRole('textbox',{name:'Buscar no calendário'}).fill('Aries');
    await expect(panel.getByTestId('timeline-entry')).toHaveCount(1);
    await expect(panel.getByTestId('timeline-entry')).toContainText('19:00');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+3);
    await panel.getByRole('button',{name:'Ver edição',exact:true}).click();
    await expect(page.getByRole('article',{name:'Aries Cup · edição 24'})).toBeVisible();
    expect(errors).toEqual([]);console.log(width,'Calendar filters, no overflow and CM handoff passed');
    await page.close();
  }
} finally {await browser.close();}
