
import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const port = 4191;
const existing = process.argv.find(arg => arg.startsWith('--url='))?.slice(6);
const url = existing || 'http://127.0.0.1:' + port;
const server = existing ? null : spawn(process.execPath, [resolve('node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port',String(port),'--strictPort'], { windowsHide: true, stdio: 'ignore' });
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let browser;
const hiddenCardRatings = /(?:Deck Score|Meta Power|Poder\s+\d+\s+pts|Contrib\. Deck|Bônus Gold|Fator Estilo|\b\d+\s+pts estimados|de força média das cartas)/i;
async function nav(page,name) {
  const mobile = page.getByRole('navigation',{name:'Navegação mobile'});
  if ((name === 'Team Trials' || name === 'Champions Meeting') && page.viewportSize().width < 768) {
    await mobile.getByRole('button',{name:'PvP',exact:true}).click({timeout:30000});
    await page.getByRole('group',{name:'Modos PvP'}).getByRole('button',{name,exact:true}).click();
  } else {
    await page.getByRole('navigation').getByRole('button',{name,exact:true}).filter({visible:true}).first().click({timeout:30000});
  }
}
try {
  for(let i=0;i<80;i++){ try { if((await fetch(url)).ok)break; } catch {} await new Promise(r=>setTimeout(r,250));if(i===79)throw Error('Preview server unavailable'); }
  browser=await chromium.launch({headless:true,...(existsSync(edge)?{executablePath:edge}:{})});
  for(const width of (process.argv.includes('--mobile') ? [390] : [1280,390])){
    const page=await browser.newPage({viewport:{width,height:920},reducedMotion:'reduce'}), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      const umas=['uma_106101','uma_101001','uma_105101','uma_102701','uma_102401','uma_100601','uma_104101'];
      const cards=['card_30078','card_30028','card_30101','card_30134','card_30010','card_30137','card_30114','card_30020','card_30086','card_30017'];
      localStorage.setItem('umaoptima_theme','graphite');
      localStorage.setItem('umaoptima_owned_umas',JSON.stringify(umas.map(umaId=>({umaId,starUnlock:4,potentialLevel:5}))));
      localStorage.setItem('umaoptima_owned_cards',JSON.stringify(cards.map(cardId=>({cardId,uncapLevel:4,cardLevel:50}))));
    });
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await nav(page,'Team Trials');
    await expect(page.getByTestId('arena-recommended-style')).toBeVisible({timeout:50000});
    await page.getByRole('button',{name:/Abrir Ranking do seu invent/}).click();
    await page.locator('.arena-inventory-rank-card button').filter({hasText:'King Halo'}).first().click();
    const guide=page.getByTestId('arena-selected-guide');
    await expect(guide).toBeVisible({timeout:30000});
    await expect(guide.getByText(/Sinergia do deck:/)).toBeVisible();
    await guide.getByRole('button',{name:/Abrir Quais cartas usar/}).click();
    await expect(guide.getByText(/^Sinergia (Alta|Boa|Moderada|Baixa)$/).first()).toBeVisible();
    await expect(guide).not.toContainText(hiddenCardRatings);
    await page.getByRole('tab',{name:'Análise',exact:true}).click();
    await expect(page.getByText('Resumo da otimização')).toBeVisible();
    await expect(page.getByText(/Seu time: \d+\/15 Umas/)).toBeVisible();
    await page.getByRole('tab',{name:'Comparar decks',exact:true}).click();
    await expect(page.getByText(/Comparação Slot a Slot/)).toBeVisible();
    await expect(page.locator('main')).not.toContainText(hiddenCardRatings);
    await page.getByRole('tab',{name:'Cartas',exact:true}).click();
    await expect(page.getByText('Melhores Cartas do Seu Inventário para Team Trials')).toBeVisible();
    await expect(page.locator('main')).not.toContainText(hiddenCardRatings);
    await nav(page,'Inventário');
    const cardsTray=page.getByRole('button',{name:'Abrir bandeja de Cartas',exact:true});
    if(await cardsTray.isVisible()) await cardsTray.click();
    const edit=page.getByRole('button',{name:/Editar carta Matikanefukukitaru/}).first();
    await expect(edit).toBeVisible({timeout:20000});
    await edit.click();
    const editModal=page.getByRole('dialog',{name:'Editar carta de suporte'});
    await expect(editModal).toContainText('Iniciais +150');
    await expect(editModal).not.toContainText(hiddenCardRatings);
    await editModal.getByRole('button',{name:'Fechar edição de carta',exact:true}).click();
    await expect(editModal).not.toBeVisible();
    console.log(width, 'Arena and inventory OK');
    await nav(page,'Guias');
    await page.getByRole('tab',{name:'Analisar & Comparar Cartas',exact:true}).click();
    await expect(page.getByTestId('card-analysis-panel')).toBeVisible();
    await expect(page.getByTestId('card-analysis-panel')).not.toContainText(/(?:Power \(Geral\)|Power \((?:Sprint|Mile|Medium|Long)\)|0LB[\s\S]{0,20}\d+ pts)/);
    await page.getByRole('tab',{name:'Tier List do Meta',exact:true}).click();
    await page.getByRole('group',{name:'Categoria da Tier List do Meta'}).getByRole('button',{name:'Cartas',exact:true}).click();
    await page.getByRole('button',{name:'Ranking técnico',exact:true}).click();
    const list=page.getByRole('list',{name:'Ranking técnico de cartas'});
    await expect(list).toBeVisible();
    await expect(list).not.toContainText(/\d+\s+pts/);
    expect(errors).toEqual([]);
    console.log(width, 'Arena guide, deck comparison, ranking cards, inventory edit, card guide and technical tier passed');
    await page.close();
  }
} finally { await browser?.close(); server?.kill(); }
