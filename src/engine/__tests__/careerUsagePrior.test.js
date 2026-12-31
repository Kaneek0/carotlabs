import {beforeAll,it,expect} from 'vitest';
import snapshot from '../../data/community_support_usage.json';
import {resolveCareerUsagePrior,MAX_CAREER_USAGE_BONUS} from '../careerUsagePrior';
import {findExplicitMetaEntry} from '../metaCompare';
import {GameRepository} from '../GameRepository';
import {RecommendationEngine} from '../RecommendationEngine';
const ctx={scenarioId:'scenario_grandmasters',distance:'Medium',style:'PaceChaser',surface:'Turf',goalMode:'career',umaId:'uma_100101'};
let repo,engine;
beforeAll(async()=>{repo=new GameRepository();await repo.init();engine=new RecommendationEngine(repo);});
it('uses only the observed 30-day Career scenario marginal with modest bonus',()=>{
 const map={scenario_ura:'1',scenario_unity_cup:'2',scenario_grand_live:'3',scenario_mnt:'4',scenario_grandmasters:'5'};
 for(const [scenarioId,key] of Object.entries(map)){
  const prior=resolveCareerUsagePrior({...ctx,scenarioId},snapshot);
  expect(prior.sample.scope).toBe('scenario');
  expect(prior.sample.builds).toBe(snapshot.periods['30'][key].careers.decks);
  expect(prior.usage.length).toBeGreaterThan(5);
  expect(Math.max(...Object.values(prior.cardBonuses))).toBeLessThanOrEqual(MAX_CAREER_USAGE_BONUS);
  expect(prior.keyCardIds).toBeUndefined();expect(prior.ratio).toBeUndefined();
 }
 expect(resolveCareerUsagePrior({...ctx,goalMode:'team_trials'},snapshot)).toBeNull();
 expect(resolveCareerUsagePrior({...ctx,scenarioId:'missing'},snapshot)).toBeNull();
});
it('does not present another strategy as an exact editorial reference',()=>{
 expect(findExplicitMetaEntry({...ctx,scenarioId:'scenario_ura',style:'NoSuchStyle',exactContext:true})).toBeNull();
});
it('uses modeled inventory rank with same observed prior in all candidates, no curated six-card lock',()=>{
 const ownedCards=repo.getAllSupportCards().map((c,i)=>({cardId:c.id,uncapLevel:i%5}));
 const opts={preferCurated:true,observedCareer:true,careerUsageSnapshot:snapshot,skipAlternatives:true,skipParents:true};
 const r=engine.generateBestDecks({ownedCards,ownedUmas:[]},ctx.umaId,ctx.scenarioId,ctx.distance,ctx.style,ctx.surface,ctx.goalMode,opts);
 expect(r.primaryDeck.id).not.toBe('curated_inventory');
 const prior=resolveCareerUsagePrior(ctx,snapshot);
 for(const deck of r.decks){expect(deck.recommendedDeck).toHaveLength(6);expect(deck.metaGuideCardBonuses).toEqual(prior.cardBonuses)}
 const ref=engine.generateMetaReferenceDeck(ctx.umaId,ctx.scenarioId,ctx.distance,ctx.style,ctx.surface,ctx.goalMode,ownedCards,opts);
 expect(ref.sourceMode).toBe('app_ideal_fallback');expect(ref.sample.scope).toBe('scenario');expect(ref.cards).toHaveLength(6);
 expect(ref.sourceLabel).toContain('cenário');
 const comp=engine.compareToMeta(r.primaryDeck,ref,{...ctx,ownedCards,fixedReference:true,forceAppFallback:true});
 expect(comp.sourceLabel).toBe(ref.sourceLabel);expect(comp.sourceMeta.sample.scope).toBe('scenario');
});
