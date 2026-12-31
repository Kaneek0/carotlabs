import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
const url=process.argv.find(a=>a.startsWith('--url='))?.slice(6)||'http://127.0.0.1:3000/';
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser=await chromium.launch({headless:true,...(existsSync(edge)?{executablePath:edge}:{})});
try {
  for(const width of [1280,390]){
    const page=await browser.newPage({viewport:{width,height:920},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-31T07:30:00Z'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    if(width<768){
      await page.getByRole('navigation',{name:'Navegação mobile'}).getByRole('button',{name:'PvP',exact:true}).click();
      await page.getByRole('group',{name:'Modos PvP'}).getByRole('button',{name:'Champions Meeting',exact:true}).click();
    }else await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('button',{name:'Champions Meeting',exact:true}).click();
    const guide=page.getByRole('region',{name:'Recomendações dinâmicas de Champions Meeting'});
    await expect(guide).toBeVisible();
    await expect(guide).toContainText('Aries Cup');
    await expect(guide).toContainText('2133 m');
    for(const style of ['Front Runner','Runaway','Pace Chaser','Late Surger','End Closer']){
      await page.getByRole('group',{name:'Estilo de corrida'}).getByRole('button',{name:style,exact:true}).click();
      await guide.getByRole('button',{name:'Referência MLB'}).click();
      await expect(guide.getByTestId('dynamic-cm-deck').locator('li')).toHaveCount(6);
      await expect(guide.getByRole('region',{name:'Skills calculadas'})).toBeVisible();
      await expect(guide.getByRole('region',{name:'Parents e Sparks calculados'})).toBeVisible();
      await expect(guide.getByRole('button',{name:'Meu inventário'})).toBeVisible();
      await guide.getByRole('button',{name:'Meu inventário'}).click();
      await expect(guide.getByRole('button',{name:'Meu inventário'})).toHaveAttribute('aria-pressed','true');
      await guide.getByRole('button',{name:'Referência MLB'}).click();
    }
    await page.getByRole('group',{name:'Calendário de Champions Meeting'}).getByRole('button',{name:/Projeções/}).click();
    await expect(guide).toContainText('condições projetadas do JP');
    await page.getByRole('group',{name:'Calendário de Champions Meeting'}).getByRole('button',{name:/Histórico Global/}).click();
    await page.getByRole('button',{name:/CM 23 · Pisces Cup/}).click();
    await expect(page.getByRole('region',{name:'Decks de suporte para a Pisces Cup'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    expect(errors).toEqual([]);
    console.log(width,'Aries 5 styles, inventory, parents, projection and archived Pisces passed');
    await page.close();
  }
} finally {await browser.close();}
