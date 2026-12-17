import { expect, it } from 'vitest';
import master from '../data/game_master.json';
import { PISCES_DECKS, PISCES_SKILL_BUILDS } from '../data/championsPiscesRecipes';
import { CM_EDITIONS, cmBuildContext, getCmRecommendations } from '../data/championsMeetingEditions';
import { getCmDeckPreview } from './cmDeckPreview';
import { RACE_SKILLS, raceMessage } from './umalatorRace';

const cards = master.supportCards;
const umas = master.umas;
const pisces = CM_EDITIONS.find((edition) => edition.number === 23);
const uma = (id) => umas.find((item) => item.id === id);

it('builds six compatible slots and correctly reports one borrow for the owned Pisces deck', () => {
  const owned = ['30101','30028','30031','30134','30127','30146'].map((id) => ({ cardId: 'card_' + id, uncapLevel: 4 }));
  const result = getCmDeckPreview(PISCES_DECKS.PaceChaser[0],cards,owned,uma('uma_100602'));
  expect(result).toMatchObject({ ownedCount: 5, loanCount: 1, missingCount: 0 });
  expect(result.rows).toHaveLength(6);
  expect(result.rows.find((row) => row.status === 'loan').card.id).toBe('card_30137');
  expect(result.rows.some(({ card, alternatives }) => [card, ...alternatives.map((alt) => alt.card)].some((pick) => pick?.name.startsWith('Oguri Cap')))).toBe(false);
  const withoutCards = getCmDeckPreview(PISCES_DECKS.PaceChaser[0],cards,[],uma('uma_100602'));
  expect(withoutCards).toMatchObject({ ownedCount: 0, loanCount: 1, missingCount: 5 });
});

it('keeps recipes tied to the catalog, with distinct support characters and known game skills', () => {
  for (const recipes of Object.values(PISCES_DECKS)) for (const recipe of recipes) {
    expect(recipe.slots).toHaveLength(6);
    for (const slot of recipe.slots) expect(slot.cards.every((id) => cards.some((c) => c.id === id && c.server === 'global'))).toBe(true);
    const six = getCmDeckPreview(recipe,cards,[],uma('uma_106802'),'reference').rows.map((r) => r.card);
    expect(six.filter(Boolean)).toHaveLength(6);
    expect(six.every((card) => !card.name.startsWith('Kitasan Black'))).toBe(true);
    expect(new Set(six.map((card) => card.name.replace(/ \(.*\)$/,''))).size).toBe(6);
  }
  for (const entries of Object.values(PISCES_SKILL_BUILDS))
    for (const list of Object.values(entries)) expect(list.every((skill) => RACE_SKILLS.has(skill.id))).toBe(true);
});

it('uses dedicated Runaway recommendations and verifies the Oonige handoff', () => {
  const view = getCmRecommendations({ edition: pisces, style: 'Runaway', umas, ownedUmas: [{umaId:'uma_100201'}] });
  expect(view.global.map(({ umaId })=>umaId)).toEqual(['uma_100201','uma_106601']);
  expect(view.alternatives).toEqual([]);
  expect(cmBuildContext(pisces,'Runaway')).toMatchObject({style:'FrontRunner',cmRace:{requestedStyle:'Runaway'}});
  const stats = { speed:1450, stamina:1000, power:1200, guts:650, wisdom:1100 };
  expect(raceMessage(pisces,[
    {uma:uma('uma_100201'),style:'Runaway',stats},
    {uma:uma('uma_106601'),style:'FrontRunner',stats},
  ]).data).toMatchObject({uma1:{strategy:'Oonige',strategyAptitude:'A'},uma2:{strategy:'Nige'}});
});
