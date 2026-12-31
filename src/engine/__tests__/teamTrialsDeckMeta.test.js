import {beforeAll,describe,it,expect} from 'vitest';
import snapshot from '../../data/team_trials_deck_usage.json';
import {resolveTeamTrialsDeckMeta,getMetaCardGuidanceBonus,applyObservedArchetypes} from '../teamTrialsDeckMeta';
import {GameRepository} from '../GameRepository';
import {RecommendationEngine} from '../RecommendationEngine';
import {scoreDeckComponents} from '../deckScore';

const ctx={scenarioId:'scenario_grandmasters',distance:'Medium',style:'PaceChaser',surface:'Turf',goalMode:'team_trials'};
let repo,engine;
beforeAll(async()=>{repo=new GameRepository();await repo.init();engine=new RecommendationEngine(repo);});
describe('observed multiweek Team Trials deck meta',()=>{
  it('has honest complete-deck and deduplication denominators and no individual trainers',()=>{
    expect(snapshot.weeks.length).toBeGreaterThanOrEqual(5);
    expect(snapshot.teamWeeks).toBe(snapshot.weeks.length*100);
    expect(snapshot.completeDecks).toBe(snapshot.uniqueBuilds+snapshot.duplicateBuildObservations);
    expect(snapshot.observations).toBe(snapshot.weeks.reduce((n,w)=>n+w.observations,0));
    expect(Object.entries(snapshot.groups).filter(([key])=>key.split('|').length===2).reduce((n,[,g])=>n+g.builds,0)).toBe(snapshot.uniqueBuilds);
    for(const g of Object.values(snapshot.groups)){
      expect(g.cards.reduce((n,c)=>n+c[1],0)).toBe(g.builds*6);
      expect(g.cards.every(([,n,sum,known])=>n<=g.builds&&known<=n&&sum<=4*known)).toBe(true);
      expect(g.ratios.reduce((n,[,count])=>n+count,0)).toBe(g.knownRatioBuilds);
    }
    expect(JSON.stringify(snapshot)).not.toContain('viewer_id');
  });
  it('uses the actual Medium Pace Chaser cohort rather than the old static ratio',()=>{
    const e=resolveTeamTrialsDeckMeta(ctx,snapshot);
    expect(e.sample.scope).toBe('strategy');expect(e.sample.builds).toBeGreaterThan(150);
    expect(e.ratio).toEqual({Group:1,Guts:1,Speed:2,Wisdom:2});
    expect(e.usage.length).toBeGreaterThan(20);
    expect(e.usage.every(row=>row.count/e.sample.builds===row.share)).toBe(true);
    expect(getMetaCardGuidanceBonus('unsampled', e)).toBe(0);
    expect(Math.max(...Object.values(e.cardBonuses))).toBeLessThanOrEqual(32);
  });
  it('labels exact-to-division fallback and refuses unrelated or unsupported data',()=>{
    const exact=resolveTeamTrialsDeckMeta(ctx,snapshot);
    const pack={...snapshot,groups:{'scenario_grandmasters|3|2':{...snapshot.groups['scenario_grandmasters|3|2'],builds:3},
      'scenario_grandmasters|3':snapshot.groups['scenario_grandmasters|3']}};
    expect(resolveTeamTrialsDeckMeta(ctx,pack).sample.scope).toBe('division');
    expect(resolveTeamTrialsDeckMeta({...ctx,surface:'Dirt'},snapshot)).toBeNull();
    expect(resolveTeamTrialsDeckMeta({...ctx,scenarioId:'scenario_ura'},snapshot)).toBeNull();
    expect(exact.sample.builds).not.toBe(resolveTeamTrialsDeckMeta(ctx,pack).sample.builds);
  });
  it('offers multiple observed ratios and keeps fallback archetypes without an observation',()=>{
    const e=resolveTeamTrialsDeckMeta(ctx,snapshot);
    const archetypes={primary:{id:'meta_primary',ratio:{Speed:2,Stamina:1,Wisdom:2,Group:1}},
      second:{id:'skill_synergy',ratio:{Speed:2,Guts:2,Wisdom:1,Group:1}},
      third:{id:'alt_balance',ratio:{Speed:3,Stamina:2,Wisdom:1}}};
    expect(applyObservedArchetypes(archetypes,null)).toBe(archetypes);
    const actual=applyObservedArchetypes(archetypes,e);
    expect(actual.primary.ratio).toEqual(e.ratios[0].ratio);
    expect(actual.second.ratio).toEqual(e.ratios[1].ratio);
  });
  it('ranks complete legal inventory decks with bounded actual frequency and consistent deck score',()=>{
    const umaId='uma_100101', ownedCards=repo.getAllSupportCards().map((card,i)=>({cardId:card.id,uncapLevel:i%5}));
    const inventory={ownedCards,ownedUmas:[{umaId,starUnlock:3,potentialLevel:5}]};
    const e=resolveTeamTrialsDeckMeta(ctx,snapshot);
    const out=engine.generateBestDecks(inventory,umaId,ctx.scenarioId,ctx.distance,ctx.style,ctx.surface,ctx.goalMode,{observedTeamTrials:true,observedDeckSnapshot:snapshot,preferCurated:true,skipAlternatives:true,skipParents:true});
    expect(out.decks.length).toBeGreaterThan(1);
    expect(out.primaryDeck.id).not.toBe('curated_inventory');
    for(const deck of out.decks){
      expect(deck.recommendedDeck).toHaveLength(6);
      expect(deck.recommendedDeck.filter(c=>c.isRental)).toHaveLength(1);
      expect(new Set(deck.recommendedDeck.map(c=>c.cardId)).size).toBe(6);
      expect(deck.metaGuidanceBonus).toBe(deck.recommendedDeck.reduce((n,c)=>n+getMetaCardGuidanceBonus(c.cardId,e),0));
      expect(deck.metaGuideCardBonuses).toEqual(e.cardBonuses);
      expect(deck.deckScore).toBe(scoreDeckComponents({training:deck.trainingScore,synergy:deck.skillSynergyScore,coverage:deck.portfolio.netAdjustment,link:deck.scenarioLinkBonus,adjustment:deck.cardAdjustment}));
    }
  });
  it('shows a genuine six-card observed deck when legal, independent of inventory',()=>{
    const umaId='uma_100101',args=[umaId,ctx.scenarioId,ctx.distance,ctx.style,ctx.surface,ctx.goalMode];
    const opts={observedTeamTrials:true,observedDeckSnapshot:snapshot,preferCurated:true};
    const ref=engine.generateMetaReferenceDeck(...args,[],opts);
    const e=resolveTeamTrialsDeckMeta(ctx,snapshot);
    expect(ref.sourceLabel).toContain('observado');
    expect(ref.cards).toHaveLength(6);
    expect(e.deckCandidates.some(c=>c.count===ref.observedDeckCount&&c.cardIds.join('|')===ref.cards.map(x=>x.cardId).join('|'))).toBe(true);
    const second=engine.generateMetaReferenceDeck(...args,[{cardId:ref.cards[0].cardId,uncapLevel:1}],opts);
    expect(second.cards.map(c=>c.cardId)).toEqual(ref.cards.map(c=>c.cardId));
  });
});
