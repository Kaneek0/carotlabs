import { chromium, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
const port=4192,existing=process.argv.find(arg=>arg.startsWith('--url='))?.slice(6),url=existing || 'http://127.0.0.1:'+port;
const master=JSON.parse(readFileSync('src/data/game_master.json','utf8'));
const cards=master.supportCards.filter(c=>c.rarity==='SSR').map(c=>c.id);
const server=existing ? null : spawn(process.execPath,[resolve('node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{windowsHide:true,stdio:'ignore'});
let browser;
try{
  for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,250));if(i===79)throw Error('Preview unavailable');}
  const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  browser=await chromium.launch({headless:true,...(existsSync(edge)?{executablePath:edge}:{})});
  const results=[];
  for (const width of [1280,390]){
    for(const theme of ['tracen','midnight','obsidian','abyss','graphite']){
    const page=await browser.newPage({viewport:{width,height:900}}), errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(({ids,theme})=>{localStorage.setItem('umaoptima_owned_umas',JSON.stringify([{umaId:'uma_100101',starUnlock:3,potentialLevel:5}]));localStorage.setItem('umaoptima_owned_cards',JSON.stringify(ids.map(cardId=>({cardId,uncapLevel:4}))));localStorage.setItem('umaoptima_theme',theme);},{ids:cards,theme});
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.getByRole('navigation').getByRole('button',{name:'Simulador',exact:true}).filter({visible:true}).first().click({timeout:15000});
    const career=page.getByTestId('career-usage-prior');
    await expect(career).toBeVisible();await expect(career).toContainText('Todas as distâncias e estratégias');
    await page.getByRole('button',{name:/Team Trials.*Wit|Team Trials.*Gold/i}).first().click({timeout:10000});
    const radio=(group,name)=>page.getByRole('radiogroup',{name:group}).getByRole('radio',{name:new RegExp('^'+name)});
    await radio('Distância Alvo','Medium').click();await radio('Estratégia / Posição','Pace Chaser').click();await radio('Pista','Turf').click();
    await page.getByTestId('btn-auto-recommend-deck').click();
    const drawer=page.getByRole('button',{name:/Uso observado no Team Trials/}).first();
    await drawer.click();
    const panel=page.getByTestId('observed-tt-deck-meta');
    await expect(panel).toBeVisible();await expect(panel).toContainText('221 builds deste contexto');await expect(panel).toContainText('4.742 builds distintas');
    await expect(panel).toContainText('Estruturas mais usadas');
    await expect(panel.getByText('Data: umas.gg')).toBeVisible();
    const score=page.getByTestId('deck-synergy');
    await expect(score).toContainText(/Sinergia (alta|boa|moderada|baixa)/i);
    const grid=page.getByTestId('build-deck-bays-grid');
    await expect(grid.getByTestId('card-synergy')).toHaveCount(6);
    await expect(grid).not.toContainText(/\d+ pts/);
    await page.getByRole('button',{name:'Abrir Destaques de início de carreira',exact:true}).click();
    const starter=page.getByTestId('initial-stat-options');
    await expect(starter).toContainText('Matikanefukukitaru');
    await expect(starter).toContainText('+150 atributos iniciais');
    await page.getByRole('button',{name:/Abrir troca de carta na Baia 1/}).click();
    const swap=page.getByTestId('deck-swap-drawer-1');
    await expect(swap).toBeVisible();
    const first=swap.locator('[data-swap-rank="1"]').first();
    await expect(first).toContainText(/Melhora a build|Menor encaixe na build|Encaixe equivalente/);
    await expect(first).toContainText(/Sinergia /);
    await expect(first).not.toContainText(/pts vs atual/);
    await first.getByRole('button',{name:'Usar',exact:true}).click();
    await expect(page.getByText(/Deck personalizado · Sinergia/)).toBeVisible();
    await expect(score).toContainText(/Sinergia /);
    await page.getByRole('button',{name:'Abrir Meta × Seu deck',exact:true}).click();
    await expect(page.getByTestId('meta-deck-comparison')).toContainText('Referência: sinergia');
    await expect(page.getByTestId('meta-deck-comparison')).not.toContainText('Score técnico');
    await radio('Pista','Dirt').click();
    await expect(page.getByText(/Sem amostra observada suficiente/)).toBeVisible();
    await expect(page.getByRole('button',{name:/Champions Meeting.*Aceleração/})).toHaveCount(0);
    await expect(page.getByRole('button',{name:/Modo Carreira.*Consistência/})).toBeVisible();
    await expect(page.getByRole('button',{name:/Team Trials.*Wit/})).toBeVisible();
    await expect(page.getByRole('button',{name:/Parents.*Blue Sparks/})).toBeVisible();
    expect(errors).toEqual([]);results.push({width,theme,pass:true});await page.close();
    }
  }
  console.log(results);
} finally {await browser?.close();server?.kill();}
