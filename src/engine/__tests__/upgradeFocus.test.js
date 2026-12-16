import { beforeAll, describe, expect, it } from 'vitest';
import { generateUpgradeGuide } from '../upgradeGuide';
import { normalizeUpgradeFocus } from '../upgradeFocus';
import { loadSkillMetaData } from '../SkillRecommender';

beforeAll(async () => { await loadSkillMetaData(); });

const stats = { Sprint: 'A', Mile: 'A', Medium: 'A', Long: 'A' };
const fronts = { FrontRunner: 'A', PaceChaser: 'C', LateBloomer: 'E', EndRunner: 'A' };
const umas = [
  { id: 'pace', name: 'Pace fixture', baseRarity: 3, surfaceAptitude: { Turf: 'A' },
    distanceAptitude: { ...stats, Long: 'C' }, styleAptitude: { ...fronts, PaceChaser: 'A' },
    awakeningSkills: [
      { skillName: 'Speed Star', potentialLevel: 3, isGold: true },
      { skillName: 'Straightaway Spurt', potentialLevel: 5 },
    ] },
  { id: 'end', name: 'End fixture', baseRarity: 3, surfaceAptitude: { Turf: 'A' },
    distanceAptitude: stats, styleAptitude: fronts, awakeningSkills: [] },
];
const cards = [
  { id: 'owned-pace', name: 'Owned Pace', rarity: 'SSR', cardType: 'Speed', hints: ['Speed Star'] },
  { id: 'owned-end', name: 'Owned End', rarity: 'SSR', cardType: 'Speed', hints: ['Straightaway Spurt'] },
  { id: 'guest-pace', name: 'Guest Pace', rarity: 'SSR', cardType: 'Speed', hints: ['Speed Star'] },
  { id: 'guest-end', name: 'Guest End', rarity: 'SSR', cardType: 'Speed', hints: ['Straightaway Spurt'] },
  { id: 'guest-sta', name: 'Guest Stamina', rarity: 'SSR', cardType: 'Stamina', hints: [] },
];
const inventory = {
  ownedUmas: umas.map((uma) => ({ umaId: uma.id, potentialLevel: 1 })),
  ownedCards: cards.slice(0, 2).map((card) => ({ cardId: card.id, uncapLevel: 0, cardLevel: 20 })),
};
const engine = {
  repo: {
    getAllSupportCards: () => cards,
    getSupportCard: (id) => cards.find((card) => card.id === id),
    getUma: (id) => umas.find((uma) => uma.id === id),
    getScenario: () => null,
  },
  calculateUmaSuitability: () => 100,
  calculateCardPowerScore: ({ uncapLevel = 0, cardLevel = 30 }) => 100 + 4 * uncapLevel + cardLevel,
  evaluateCardEventsAndEnergy: () => ({ goldTradeoff: { hasGold: false } }),
};
const arenaTeam = {
  allAssignedSlots: [{
    umaInstance: { umaId: 'end' }, assignedStyle: 'EndRunner', surface: 'Turf', distance: 'Long',
    recommendedDeck: [{ cardId: 'owned-end' }],
  }],
};
const guideFor = (focus) => generateUpgradeGuide.call(engine, inventory, arenaTeam, undefined, focus);

describe('Foco do Guia de Upgrades', () => {
  it('combina estratégia e distância sem sugerir o Despertar de uma skill incompatível', () => {
    const guide = guideFor({ distance: 'Mile', style: 'PaceChaser' });
    expect(guide.umaAwakeningUpgrades.map((uma) => uma.umaId)).toEqual(['pace']);
    expect(guide.summary.matchingUmasCount).toBe(1);
    expect(guide.summary.ownedUmasCount).toBe(2);
    const [uma] = guide.umaAwakeningUpgrades;
    expect(uma.bestStyle).toBe('PaceChaser');
    expect(uma.bestDistance).toBe('Mile');
    expect(uma.bestLockedGold?.skillName).toBe('Speed Star');
    expect(uma.relevantLockedSkills.map((skill) => skill.skillName)).toEqual(['Speed Star']);
    expect(guideFor({ distance: 'Long', style: 'PaceChaser' }).umaAwakeningUpgrades).toEqual([]);
  });

  it('troca a ordem de cartas próprias e faltantes quando a estratégia muda', () => {
    const pace = guideFor({ style: 'PaceChaser' });
    expect(pace.ownedCardUpgrades[0].cardId).toBe('owned-pace');
    expect(pace.ownedCardUpgrades[0].actionLabel).toContain('antes de considerar Uncap');
    expect(pace.targetCardsToAcquire.every((card) => !card.cardId.startsWith('owned-'))).toBe(true);
    expect(pace.targetCardsToAcquire.find((card) => card.cardId === 'guest-end').bestSkill).toBeNull();
    expect(pace.targetCardsToAcquire.findIndex((card) => card.cardId === 'guest-pace'))
      .toBeLessThan(pace.targetCardsToAcquire.findIndex((card) => card.cardId === 'guest-end'));

    const end = guideFor({ style: 'EndRunner', distance: 'Long' });
    expect(end.ownedCardUpgrades[0].cardId).toBe('owned-end');
    expect(end.ownedCardUpgrades[0].teamTrialsUsageCount).toBe(1);
    expect(pace.ownedCardUpgrades.find((card) => card.cardId === 'owned-end').teamTrialsUsageCount).toBe(0);
    expect(end.targetCardsToAcquire.findIndex((card) => card.cardId === 'guest-end'))
      .toBeLessThan(end.targetCardsToAcquire.findIndex((card) => card.cardId === 'guest-pace'));
    expect(end.targetCardsToAcquire.find((card) => card.cardId === 'guest-sta').reasons)
      .toContain('Stamina ajuda a cobrir o treino de Long.');
  });

  it('volta à visão geral sem descartar Umas nem mudar o inventário', () => {
    expect(normalizeUpgradeFocus({ distance: 'Dirt', style: 'bogus' })).toEqual({ distance: 'ALL', style: 'ALL' });
    const general = guideFor();
    expect(general.umaAwakeningUpgrades).toHaveLength(2);
    expect(general.ownedCardUpgrades).toHaveLength(2);
    expect(inventory.ownedCards.every(({ cardLevel }) => cardLevel === 20)).toBe(true);
  });
});
