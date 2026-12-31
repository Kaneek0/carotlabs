import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const url=process.argv.find(a=>a.startsWith('--url='))?.slice(6)||'http://127.0.0.1:3000/';
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser=await chromium.launch({headless:true,...(existsSync(edge)?{executablePath:edge}:{})});
const themes=['tracen','midnight','obsidian','abyss','graphite'];
try {
  for(const width of [1280,390]){
    const page=await browser.newPage({viewport:{width,height:920},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-31T07:57:00Z'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    if(width<768){
      await page.getByRole('navigation',{name:'Navegação mobile'}).getByRole('button',{name:'PvP',exact:true}).click();
      await page.getByRole('group',{name:'Modos PvP'}).getByRole('button',{name:'Champions Meeting',exact:true}).click();
    }else await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('button',{name:'Champions Meeting',exact:true}).click();
    const guide=page.getByRole('region',{name:'Recomendações dinâmicas de Champions Meeting'});
    await guide.getByRole('button',{name:'Referência MLB'}).click();
    await page.getByRole('group',{name:'Estilo de corrida'}).getByRole('button',{name:'End Closer',exact:true}).click();
    await guide.getByRole('button',{name:'Uma treinando'}).click();
    await page.locator('[popover][data-open="true"]').getByRole('button',{name:/Mr\. C\.B\./}).first().click();
    const essential=guide.getByRole('region',{name:'Skills essenciais do CM'});
    const skills=guide.getByRole('region',{name:'Skills calculadas'});
    await expect(essential.locator('details')).toHaveCount(0);
    const essentialsView=essential.getByTestId('cm-skill-view-essential');
    const sourceView=essential.getByTestId('cm-skill-view-sources');
    await expect(essentialsView).toHaveAttribute('aria-pressed','true');
    await sourceView.click();
    await expect(sourceView).toHaveAttribute('aria-pressed','true');
    const sources=essential.getByTestId('cm-verified-source-list');
    await expect(sources.getByTestId('cm-skill-card').first()).toBeVisible();
    for(const card of await sources.getByTestId('cm-skill-card').all()){
      await expect(card.getByTestId('cm-additional-source-names').locator('li').first()).toBeVisible();
      const icon=card.locator('img[data-skill-icon]');
      await icon.scrollIntoViewIfNeeded();
      await expect.poll(()=>icon.evaluate(el=>el.complete&&el.naturalWidth>0)).toBeTruthy();
      expect(await icon.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(28);
    }
    await essentialsView.click();
    await expect(essential.getByTestId('cm-essential-grid')).toBeVisible();
    const more=skills.getByTestId('cm-extra-skills-drawer');
    await expect(more).toBeVisible();
    await more.locator('summary').click();
    const main=skills.getByTestId('cm-main-skill-list'),extra=skills.getByTestId('cm-extra-skill-list');
    await expect(main.getByTestId('cm-skill-card')).toHaveCount(8);
    expect(await extra.getByTestId('cm-skill-card').count()).toBeGreaterThan(0);
    for(const list of [main,extra,essential.getByTestId('cm-essential-grid')]){
      const icons=list.locator('img[data-skill-icon]');
      expect(await icons.count()).toBeGreaterThan(0);
      for(const icon of await icons.all()){
        await icon.scrollIntoViewIfNeeded();
        await expect.poll(()=>icon.evaluate(el=>el.complete&&el.naturalWidth>0)).toBeTruthy();
        expect(await icon.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(28);
      }
    }
    for(const theme of themes){
      await page.evaluate(t=>{localStorage.setItem('umaoptima_theme',t);window.dispatchEvent(new Event('carotlabs-theme-sync'));},theme);
      await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
      // No horizontal overflow even with both drawers open.
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
      await expect(essential.getByTestId('cm-essential-grid')).toBeVisible();
      for(const id of ['conditional','adjustments','sources']){
        const button=essential.getByTestId('cm-skill-view-'+id);
        await button.click();
        await expect(button).toHaveAttribute('aria-pressed','true');
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
        if(id==='sources'){
          await expect(sources.getByTestId('cm-skill-card').first()).toBeVisible();
          if(theme==='graphite'&&width===1280) await sources.screenshot({path:join(tmpdir(),'carot-cm-verified-sources.png')});
        }
      }
      await essentialsView.click();
      await expect(extra.getByTestId('cm-skill-card').first()).toBeVisible();
      if(theme==='graphite'&&width===1280){
        await essential.getByTestId('cm-essential-grid').screenshot({path:join(tmpdir(),'carot-cm-essential-graphite.png')});
        await main.screenshot({path:join(tmpdir(),'carot-cm-compatible-graphite.png')});
      }
    }
    expect(errors).toEqual([]);
    console.log(width,'five themes; four compact views, verified sources and real icons passed');
    await page.close();
  }
}finally{await browser.close();}
