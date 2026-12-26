
import { describe, it, expect } from 'vitest';
import { eligibleSwapCards, rankDeckSwapCards } from '../deckSwapRanking';
const master = (id, name) => ({ id, name, rarity: 'SSR', cardType: 'Speed', hints: [] });
const cards = new Map([
  ['current', master('current','Current Uma (SSR)')],
  ['occupied', master('occupied','Other Uma (SSR)')],
  ['same-character', master('same-character','Other Uma (SR)')],
  ['good', master('good','Good Uma (SSR)')],
  ['strong', master('strong','Strong Uma (SSR)')],
]);
const repo={getSupportCard: id => cards.get(id)};
const slot=(cardId,bayNumber,trainingScore=100)=>({cardId,bayNumber,trainingScore,synergyScore:0});
const slots=[slot('current',1),slot('occupied',2)];
const candidates=[slot('good',99,150),slot('strong',99,250)];

describe('Deck swap recommendations',()=>{
 it('excludes current and other occupied cards, character conflicts and duplicates',()=>{
  const pool=[...slots,slot('same-character',3),...candidates,candidates[0]];
  expect(eligibleSwapCards(repo,slots,slots[0],pool).map(x=>x.cardId)).toEqual(['good','strong']);
 });
 it('uses whole-deck score and prioritizes coverage of selected Parent sparks when requested',()=>{
  const ctx={distance:'Mile',style:'FrontRunner',surface:'Turf',goalMode:'career'};
  const ranked=rankDeckSwapCards({repo,slots,targetSlot:slots[0],candidates,context:ctx,currentScore:100});
  expect(ranked.map(x=>x.cardId)).toEqual(['strong','good']);
  expect(ranked[0].deckScoreDelta-ranked[1].deckScoreDelta).toBe(100);
  expect(ranked.map(x=>x.swapRank)).toEqual([1,2]);
  const withSpark=[{...candidates[0],parentSkillMatches:[{key:'desired'}]},candidates[1]];
  const parents=rankDeckSwapCards({repo,slots,targetSlot:slots[0],candidates:withSpark,context:{...ctx,goalMode:'parents',parentGoal:{skills:['desired']}},currentScore:100});
  expect(parents[0].cardId).toBe('good');
  expect(parents[0].parentCoverageDelta).toBe(1);
 });
});
