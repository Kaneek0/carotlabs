import { describe, expect, it } from 'vitest';
import gameMaster from '../../data/game_master.json';
import eventData from '../../data/support_events_data.json';
import { estimateEventEnergy, evaluateCardEventsAndEnergy } from '../cardScoring';
import { mapUmaToolsSupportCard } from '../UmaToolsMapper';

describe('support card base Energy and starting stats', () => {
  it('uses the best single Light Hello event, not the sum across events', () => {
    const lightHello = eventData[30052];
    const card = { events: lightHello.events, effectsByLB: lightHello.energyEffectsByLB };
    expect(evaluateCardEventsAndEnergy(card, 4).summary).toMatchObject({
      totalBestEnergy: 195,
      bestEnergyGain: 50,
      bestEstimatedEnergyGain: 80,
    });
    expect(evaluateCardEventsAndEnergy(card, 0).summary.bestEstimatedEnergyGain).toBe(70);
  });

  it('does not multiply losses and truncates fractional positive recovery', () => {
    expect(estimateEventEnergy(-15, 60)).toBe(-15);
    expect(estimateEventEnergy(25, 30)).toBe(32);
    expect(estimateEventEnergy(50, 0)).toBe(50);
  });

  it('maps all five initial effects apart from training and Friendship Gauge', () => {
    const card = mapUmaToolsSupportCard({
      SupportId: 30036,
      SupportRarity: 'SSR',
      SupportEffects: [3, 9, 10, 11, 12, 13, 14].map((id) => ({
        id, values: Array(10).fill(0).concat(id),
      })),
    });
    expect(card.effectsByLB[0].initialStats).toEqual({});
    expect(card.effectsByLB[4]).toMatchObject({
      initialStatGauge: 14,
      statBonus: { Speed: 3 },
      initialStats: { Speed: 9, Stamina: 10, Power: 11, Guts: 12, Wit: 13 },
    });
  });

  it('matches the published Riko and Progenitors and Guides initial attributes', () => {
    const get = (id) => gameMaster.supportCards.find((card) => card.rawId === id).effectsByLB;
    expect(get('30036')[0].initialStats).toBeUndefined();
    expect(get('30036')[3].initialStats.Stamina).toBe(15);
    expect(get('30036')[4].initialStats.Stamina).toBe(30);
    expect(get('30137')[4].initialStats.Power).toBe(35);
  });
});
