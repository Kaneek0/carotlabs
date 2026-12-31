
import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
const url = process.argv.find(arg => arg.startsWith('--url='))?.slice(6) || 'http://127.0.0.1:3000/';
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = await chromium.launch({headless:true,...(existsSync(edge)?{executablePath:edge}:{})});
try {
  for(const width of [1280,390]){
    const page=await browser.newPage({viewport:{width,height:920},reducedMotion:'reduce'});
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-31T07:00:00Z'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    if(width<768){
      await page.getByRole('navigation',{name:'Navegação mobile'}).getByRole('button',{name:'PvP',exact:true}).click();
      await page.getByRole('group',{name:'Modos PvP'}).getByRole('button',{name:'Champions Meeting',exact:true}).click();
    }else{
      await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('button',{name:'Champions Meeting',exact:true}).click();
    }
    const calendar=page.getByRole('group',{name:'Calendário de Champions Meeting'});
    const upcoming=calendar.getByRole('button',{name:'Atual e próximas (1)',exact:true});
    await expect(upcoming).toHaveAttribute('aria-pressed','true');
    const aries=page.getByRole('article',{name:'Aries Cup · edição 24'});
    await expect(aries).toBeVisible();
    await expect(aries).toContainText('Confirmada no Global');
    await expect(aries).toContainText('Kyoto · 3200 m · Turf · Long');
    await expect(aries).toContainText('Traçado: Externo');
    await expect(aries).toContainText('Período: Tarde');
    const schedule=aries.getByRole('region',{name:'Calendário anunciado'});
    await expect(schedule).toContainText(/Seleção de liga\s*04\/01\/2027,?\s*19:00/);
    await expect(schedule).toContainText(/Round 1\s*07\/01\/2027,?\s*19:00/);
    await expect(schedule).toContainText(/Encerramento estimado: 13\/01\/2027,?\s*18:59\. Não confirmado/);
    await expect(aries.getByRole('link',{name:'Aviso oficial da Cygames'})).toHaveAttribute('href','https://umamusume.com/news/1237/');
    await expect(aries.getByRole('button',{name:'Abrir Simulador de Builds'})).toHaveCount(0);
    await calendar.getByRole('button',{name:'Projeções (25)',exact:true}).click();
    await expect(page.getByRole('button',{name:/CM 24 · Aries Cup/})).toHaveCount(0);
    await expect(page.getByRole('button',{name:/CM 25 · MILE/})).toBeVisible();
    await calendar.getByRole('button',{name:'Histórico Global (23)',exact:true}).click();
    await expect(page.getByRole('button',{name:/CM 23 · Pisces Cup/})).toBeVisible();
    await upcoming.click();
    await aries.getByRole('button',{name:'Simular nesta pista'}).click();
    await expect(page.getByRole('heading',{name:'Simulador de Corridas',exact:true})).toBeVisible();
    await expect(page.getByLabel('Pista da edição')).toContainText(/Aries Cup/);
    expect(errors).toEqual([]);
    console.log(width,'Aries current/upcoming, BRT dates, estimated end, no duplicate, archived Pisces, race handoff passed');
    await page.close();
  }
} finally { await browser.close(); }
