import { chromium, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const port=4187, url='http://127.0.0.1:'+port;
const meta=JSON.parse(readFileSync('src/data/skill_meta.json','utf8'));
const master=JSON.parse(readFileSync('src/data/game_master.json','utf8'));
const cards=master.supportCards.filter(c=>c.rarity==='SSR').map(c=>c.id);
const server=spawn(process.execPath,[resolve('node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{windowsHide:true,stdio:'ignore'});
let browser;
try{
  for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{} await new Promise(r=>setTimeout(r,200));if(i===59)throw Error('Preview unavailable');}
  const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  browser=await chromium.launch({headless:true,...(existsSync(edge)?{executablePath:edge}:{})});
  const results=[];
  const profiles=[['Medium','Pace Chaser','PaceChaser','Turf'],['Mile','Front Runner','FrontRunner','Turf'],
    ['Long','End Closer','EndRunner','Turf'],['Sprint','Late Surger','LateBloomer','Dirt']];
  for(const width of [1280,390]) {
    const page=await browser.newPage({viewport:{width,height:850}}); const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript((ids)=>{localStorage.setItem('umaoptima_owned_umas', JSON.stringify([{umaId:'uma_100101',starUnlock:3,potentialLevel:5}]));localStorage.setItem('umaoptima_owned_cards',JSON.stringify(ids.map(cardId=>({cardId,uncapLevel:4}))));localStorage.setItem('umaoptima_theme','graphite');},cards);
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.getByRole('navigation').getByRole('button',{name:'Simulador',exact:true}).filter({visible:true}).first().click({timeout:15000});
    const radio=(group,name)=>page.getByRole('radiogroup',{name:group}).getByRole('radio',{name:new RegExp('^'+name)});
    for(const [distance,label,style,surface] of profiles) {
      await radio('Distância Alvo',distance).click();await radio('Estratégia / Posição',label).click();await radio('Pista',surface).click();
      await page.getByRole('tab',{name:/^Deck/}).click({timeout:15000});
      const button=page.getByTestId('btn-auto-recommend-deck');
      if(await button.isVisible())await button.click();
      await page.getByRole('tab',{name:/Skills & Golds/}).click({timeout:15000});
      await page.getByRole('button',{name:'Todas as opções',exact:true}).click();
      const names=await page.locator('.build-skill-name').allTextContents();
      if(!names.length)throw Error('Empty skills list');
      const leaks=names.flatMap(n=>{const s=meta.byId[meta.byName[n.toLowerCase().trim()]];return s&&((s.distances&&!s.distances.includes(distance))||(s.styles&&!s.styles.includes(style))||(s.surface&&s.surface!==surface))?[n]:[]});
      expect(leaks).toEqual([]);
      await page.getByRole('button',{name:'Prioridades',exact:true}).click();
      results.push({width,distance,style,surface,skills:names.length});
    }
    expect(errors).toEqual([]);await page.close();
  }
  console.log(JSON.stringify(results,null,2));
} finally {await browser?.close();server.kill();}
