import { beforeAll, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import { evaluateCardEventsAndEnergy } from '../cardScoring';
import { scoreDeckComponents, deckCardAdjustment } from '../deckScore';
import { rankDeckSwapCards } from '../deckSwapRanking';
import snapshot from '../../data/team_trials_deck_usage.json';

describe('Integrity of technical scoring', () => {
  let repo, engine;
  const umaId='uma_103201', scenarioId='scenario_grandmasters';
  const args=[umaId,scenarioId,'Medium','PaceChaser','Turf','team_trials'];
  const opts={observedTeamTrials:true,observedDeckSnapshot:snapshot,preferCurated:true,skipAlternatives:true,skipParents:true};
  beforeAll(async()=>{repo=new GameRepository();await repo.init();engine=new RecommendationEngine(repo);});
  it('credits real Matikanefukukitaru starting stats separately from Friendship',()=>{
    const master=repo.getAllSupportCards().find(c=>c.name.includes('Matikanefukukitaru') && c.cardType==='Speed' && c.rarity==='SSR');
    expect(master).toBeTruthy();
    const full=engine.getCardPowerBreakdown({cardId:master.id,uncapLevel:4},'Medium');
    expect(Object.values(full.stats.initialStats).reduce((n,v)=>n+v,0)).toBe(150);
    expect(full.contributions.initialStats).toBeGreaterThan(0);
  });
  it('distinguishes possible RNG recovery, safe choices and unavoidable loss',()=>{
    const forced=evaluateCardEventsAndEnergy({events:[{choices:[{option:'Única (RNG 1/2)',energy:2},{option:'Única (RNG 2/2)',energy:-5}]}]});
    expect(forced.summary).toMatchObject({hasUnavoidableRisk:true,totalBestEnergy:2,totalSafeEnergy:0,safeRecoveryCount:0});
    const safe=evaluateCardEventsAndEnergy({events:[{choices:[{option:'A (RNG 1/2)',energy:15},{option:'A (RNG 2/2)',energy:-5},{option:'B',energy:5}]}]});
    expect(safe.summary).toMatchObject({hasUnavoidableRisk:false,hasOptionalLoss:true,totalBestEnergy:15,totalSafeEnergy:5,safeRecoveryCount:1});
  });
  it('Mile-only hints do not increase Medium deck synergy',()=>{
    const source=repo.getSupportCard('card_30002');
    const fake={...source,hints:['Mile Corners ○','Mile Straightaways ○'],goldSkillInfo:{goldSkills:[],goldSkillStatus:'none'},events:[]};
    const result=engine.scoreCardForBuild({cardId:source.id,uncapLevel:4},fake,{distance:'Medium',style:'PaceChaser',surface:'Turf',uma:repo.getUma(umaId),goalMode:'team_trials'});
    expect(result.matchedHintDetails).toHaveLength(0);
    expect(result.synergyScore).toBe(0);
  });
  it('tests the owned-low-LB rental and ranks all displayed builds on the same estimated score',()=>{
    const entries='30137:4 30010:3 30134:1 30019:0 30028:1 30120:0 30078:2 30130:0 30016:0 30007:1 30126:2 20048:4 20041:1 30070:3 30011:4 30020:2 30097:1 30127:1 20004:4 30027:4 30041:0 30047:1 30056:1 30063:3 30077:0 30081:1 30088:4 30118:2 30119:1 30132:1';
    const inventory={ownedCards:entries.split(' ').map(e=>{const [id,lb]=e.split(':');return {cardId:'card_'+id,uncapLevel:Number(lb)};}),ownedUmas:[{umaId,potentialLevel:5,starUnlock:3}]};
    const auto=engine.generateBestDecks(inventory,...args,opts);
    const forced=engine.generateBestDecks({...inventory,rentalCardOverride:{cardId:'card_30028'}},...args,opts);
    expect(forced.primaryDeck.recommendedDeck.find(c=>c.isRental).cardId).toBe('card_30028');
    expect(auto.primaryDeck.deckScore).toBeGreaterThanOrEqual(forced.primaryDeck.deckScore);
    for(const d of auto.decks){
      const cards=d.recommendedDeck;
      expect(cards).toHaveLength(6);
      expect(new Set(cards.map(c=>c.cardId)).size).toBe(6);
      expect(cards.filter(c=>['Friend','Group'].includes(repo.getSupportCard(c.cardId).cardType)).length).toBeLessThanOrEqual(1);
      expect(d.deckScore).toBe(scoreDeckComponents({training:d.trainingScore,synergy:d.skillSynergyScore,coverage:d.portfolio.netAdjustment,link:d.scenarioLinkBonus,adjustment:deckCardAdjustment(cards)}));
      const slots=cards.map((c,i)=>({...c,bayNumber:i+1}));
      const ranked=rankDeckSwapCards({repo,slots,targetSlot:slots[0],candidates:[slots[0]],currentScore:d.deckScore,context:{distance:'Medium',style:'PaceChaser',surface:'Turf',goalMode:'team_trials',uma:repo.getUma(umaId),umaInstance:inventory.ownedUmas[0],targetStamina:d.targetStats.Stamina,linkCardId:repo.getScenario(scenarioId).linkCardId,linkBonus:d.scenarioLinkBonus}});
      expect(ranked[0].deckScoreDelta).toBe(0);
    }
    expect(scoreDeckComponents({training:100,meta:999})).toBe(100);
  });
});
