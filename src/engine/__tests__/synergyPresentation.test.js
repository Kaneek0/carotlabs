import { beforeAll, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import { describeCardSynergy, describeDeckSynergy, describeSwapImpact } from '../synergyPresentation';
describe('Contextual synergy presentation', ()=>{
  let repo, engine;
  beforeAll(async()=>{repo=new GameRepository();await repo.init();engine=new RecommendationEngine(repo)});
  const profile={distance:'Medium',style:'PaceChaser',surface:'Turf',goalMode:'team_trials'};
  it('does not invent a grade without a specific profile and flags own-character conflicts',()=>{
    const c=repo.getSupportCard('card_30078');
    expect(describeCardSynergy(c).label).toBe('Sem perfil');
    const ownUma=repo.getAllUmas().find(u=>u.name===c.name.replace(/ \(SSR\)$/,''));
    expect(ownUma).toBeTruthy();
    expect(describeCardSynergy({master:c,uncapLevel:4},{...profile,repo,uma:ownUma}).label).toBe('Baixa');
  });
  it('highlights real Fuku starting gains at MLB, especially for Trackblazer, without using popularity',()=>{
    const c=repo.getSupportCard('card_30078');
    const base={...profile,repo,uma:repo.getUma('uma_103201')};
    const track=describeCardSynergy({master:c,uncapLevel:4},{...base,scenario:repo.getScenario('scenario_mnt')});
    const gm=describeCardSynergy({master:c,uncapLevel:4},{...base,scenario:repo.getScenario('scenario_grandmasters')});
    expect(track.reasons.join(' ')).toContain('+150 atributos iniciais');
    expect(track.fit).toBeGreaterThan(gm.fit);
    expect(['Boa','Alta']).toContain(track.label);
    expect(describeCardSynergy({master:c,uncapLevel:4,score:999999},{...base,scenario:repo.getScenario('scenario_mnt')}).label).toBe(track.label);
  });
  it('gives incomplete compositions an explicit state; deck grade ignores raw score',()=>{
    const ctx={...profile,repo,uma:repo.getUma('uma_103201'),scenario:repo.getScenario('scenario_grandmasters')};
    expect(describeDeckSynergy({recommendedDeck:[]},ctx).label).toBe('Incompleta');
    const inventory={ownedCards:repo.getAllSupportCards().filter(c=>c.rarity==='SSR').map(c=>({cardId:c.id,uncapLevel:4})),ownedUmas:[{umaId:'uma_103201',potentialLevel:5,starUnlock:3}]};
    const bundle=engine.generateBestDecks(inventory,'uma_103201','scenario_grandmasters','Medium','PaceChaser','Turf','champions_meeting',{skipParents:true,skipAlternatives:true});
    expect(bundle.primaryDeck.goalMode).toBe('champions_meeting');
    const deck=bundle.primaryDeck;
    const first=describeDeckSynergy(deck,{...ctx,goalMode:'champions_meeting'});
    expect(first.label).not.toBe('Incompleta');
    expect(describeDeckSynergy({...deck,deckScore:0},{...ctx,goalMode:'champions_meeting'}).label).toBe(first.label);
    expect(describeSwapImpact(1)).toBe('Melhora a build');
    expect(describeSwapImpact(-1)).toBe('Menor encaixe na build');
    expect(describeSwapImpact(0)).toBe('Encaixe equivalente');
  });
});
