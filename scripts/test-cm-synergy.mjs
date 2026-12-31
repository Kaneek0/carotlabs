import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
const url=process.argv.find(a=>a.startsWith('--url='))?.slice(6)||'http://127.0.0.1:4193';
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser=await chromium.launch({headless:true,...(existsSync(edge)?{executablePath:edge}:{})});
try {
  for(const width of [1280,390]) {
    const page=await browser.newPage({viewport:{width,height:900}}), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{localStorage.setItem('umaoptima_owned_umas',JSON.stringify([{umaId:'uma_100101',starUnlock:3,potentialLevel:5}]));localStorage.setItem('umaoptima_owned_cards',JSON.stringify([{cardId:'card_30078',uncapLevel:4},{cardId:'card_30028',uncapLevel:4}]));});
    await page.goto(url,{waitUntil:'domcontentloaded'});
    if(width<768) {
      await page.getByRole('navigation',{name:'Navegação mobile'}).getByRole('button',{name:'PvP',exact:true}).click();
      await page.getByRole('group',{name:'Modos PvP'}).getByRole('button',{name:'Champions Meeting',exact:true}).click();
    } else await page.getByRole('navigation').getByRole('button',{name:'Champions Meeting',exact:true}).filter({visible:true}).first().click();
    await page.getByRole('button',{name:/Histórico Global/}).click();
    await page.getByRole('button',{name:/CM 23 · Pisces Cup/}).click();
    const score=page.getByTestId('cm-deck-synergy');
    await expect(score).toContainText('Sinergia incompleta');
    await page.getByRole('button',{name:'Referência sem inventário',exact:true}).click();
    await expect(score).toContainText(/Sinergia (alta|boa|moderada|baixa)/);
    await page.getByRole('button',{name:'Runaway',exact:true}).click();
    await page.getByRole('button',{name:'Referência sem inventário',exact:true}).click();
    await expect(score).not.toContainText('sem perfil');
    await expect(page.getByTestId('pisces-deck-card-grid')).toContainText(/Sinergia (alta|boa|moderada|baixa)/);
    await expect(page.getByRole('button',{name:'Abrir Simulador de Builds',exact:true})).toHaveCount(0);
    await expect(page.getByRole('button',{name:/Simular nesta pista/})).toBeVisible();
    await page.getByRole('navigation').getByRole('button',{name:'Simulador',exact:true}).filter({visible:true}).first().click();
    await expect(page.getByRole('button',{name:/Champions Meeting.*Aceleração/})).toHaveCount(0);
    await page.getByTestId('btn-auto-recommend-deck').click();
    await expect(page.getByTestId('deck-synergy')).toContainText('Sinergia');
    expect(errors).toEqual([]);
    console.log(width,'CM Pisces recipes and goal passed');
    await page.close();
  }
} finally {await browser.close();}
