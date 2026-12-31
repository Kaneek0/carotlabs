import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
const url=process.argv.find(a=>a.startsWith('--url='))?.slice(6)||'http://127.0.0.1:3000/';
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser=await chromium.launch({headless:true,...(existsSync(edge)?{executablePath:edge}:{})});
try{
  for(const width of [1280,390]){
    const page=await browser.newPage({viewport:{width,height:920},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-31T07:35:00Z'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    if(width<768){
      await page.getByRole('navigation',{name:'Navegação mobile'}).getByRole('button',{name:'PvP',exact:true}).click();
      await page.getByRole('group',{name:'Modos PvP'}).getByRole('button',{name:'Champions Meeting',exact:true}).click();
    }else await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('button',{name:'Champions Meeting',exact:true}).click();
    const guide=page.getByRole('region',{name:'Recomendações dinâmicas de Champions Meeting'});
    const expected=[['Front Runner','Victory Cheer!'],['Runaway','Victory Cheer!'],['Pace Chaser','Beast Mode'],['Late Surger','Claw Forward'],['End Closer','Encroaching Shadow']];
    for(const [style] of expected){
      await page.getByRole('group',{name:'Estilo de corrida'}).getByRole('button',{name:style,exact:true}).click();
      const essentials=guide.getByRole('region',{name:'Skills essenciais do CM'});
      await expect(essentials.getByTestId('cm-essential-accel')).toBeVisible();
      await expect(guide.getByTestId('cm-aptitude-Distância')).toContainText('Alvo S');
      await expect(guide.getByTestId('cm-aptitude-Pista')).toContainText('Alvo A');
    }
    // User-reported regression: Super Creek cannot obtain the exclusive Gold.
    await page.getByRole('group',{name:'Estilo de corrida'}).getByRole('button',{name:'Pace Chaser',exact:true}).click();
    await guide.getByRole('button',{name:'Uma treinando'}).click();
    const creekPopup=page.locator('[popover][data-open="true"]');
    await creekPopup.getByRole('button',{name:/Super Creek.*Murmuring Stream/}).click();
    const accel=guide.getByTestId('cm-essential-accel');
    await expect(accel).not.toContainText('Beast Mode');
    await expect(guide.getByTestId('cm-priority-inheritance')).toContainText('Herança prioritária');
    await expect(guide.getByTestId('cm-priority-inheritance')).toContainText('Triumphant Pulse');
    await guide.getByRole('button',{name:'Meu inventário'}).click();
    await expect(accel).not.toContainText('Beast Mode');
    await page.getByRole('group',{name:'Estilo de corrida'}).getByRole('button',{name:'End Closer',exact:true}).click();
    // Choose the exact Taishin or C.B. outfit which can learn the Gold acceleration.
    await guide.getByRole('button',{name:'Referência MLB'}).click();
    const choice=guide.getByRole('button',{name:'Uma treinando'});
    await choice.click();
    const popup=page.locator('[popover][data-open="true"]');
    const cb=popup.getByRole('button',{name:/Mr\. C\.B\./}).first();
    await expect(cb).toBeVisible();
    const cbName=(await cb.innerText()).trim();
    await cb.click();
    const expectedStats=await guide.getByRole('region',{name:'Build calculada'}).locator('div.grid').nth(1).locator('p').allTextContents();
    await guide.getByRole('button',{name:'Testar esta Uma'}).click();
    await expect(page.getByRole('heading',{name:'Simulador de Corridas',exact:true})).toBeVisible();
    await expect(page.getByLabel('Pista da edição')).toContainText(/Aries Cup/);
    const left=page.getByRole('group',{name:'Corredora A'});
    await expect(page.getByLabel('Variante 1',{exact:true})).toContainText(cbName);
    await expect(page.getByLabel('Estilo 1',{exact:true})).toContainText('End Closer');
    await expect(page.getByTestId('cm-imported-preset')).toContainText('Build recomendada importada');
    for(const [i,stat] of ['Speed','Stamina','Power','Guts','Wit'].entries()) await expect(page.getByLabel(stat+' 1',{exact:true})).toHaveValue(expectedStats[i]);
    await left.getByText('Aptidões e Unique',{exact:true}).click();
    const distance=left.getByRole('button',{name:'Aptidão Distância 1',exact:true});
    await expect(distance).toContainText('S');
    await left.getByRole('button',{name:'Selecionar skills da corredora A'}).click();
    await expect(page.getByRole('dialog')).toContainText('Encroaching Shadow');
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Simular corrida',exact:true}).click();
    await expect(page.locator('[aria-label="Posições da corrida"]')).toBeVisible({timeout:15000});
    await page.getByRole('button',{name:'Voltar à edição'}).click();
    await expect(guide).toContainText('Aries Cup');
    await expect(page.getByRole('group',{name:'Estilo de corrida'}).getByRole('button',{name:'End Closer',exact:true})).toHaveAttribute('aria-pressed','true');
    await expect(guide.getByRole('button',{name:'Uma treinando'})).toContainText(cbName);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    const calendar=page.getByRole('group',{name:'Calendário de Champions Meeting'});
    await calendar.getByRole('button',{name:/Histórico Global/}).click();
    await page.getByRole('button',{name:/CM 23 · Pisces Cup/}).click();
    await page.getByRole('group',{name:'Estilo de corrida'}).getByRole('button',{name:'Pace Chaser',exact:true}).click();
    const recipes=page.getByRole('region',{name:'Decks de suporte para a Pisces Cup'});
    await expect(recipes.getByRole('region',{name:'Skills essenciais do CM'})).toBeVisible();
    await recipes.getByRole('button',{name:'Testar esta build',exact:true}).click();
    await expect(page.getByTestId('cm-imported-preset')).toBeVisible();
    await expect(page.getByLabel('Pista da edição')).toContainText('Pisces Cup');
    await expect(page.getByLabel('Variante 1',{exact:true})).toContainText('Ashen Miracle');
    await expect(page.getByRole('list',{name:'Skills aplicadas à corredora A'})).toContainText('Triple 7s');
    expect(errors).toEqual([]);
    console.log(width,'5 styles, aptitude goals, exact C.B. build and race handoff passed');
    await page.close();
  }
}finally{await browser.close();}
