
import { describe, expect, it } from 'vitest';
import gameMaster from '../../data/game_master.json';
import { compareSupportEffect, estimateReferenceTraining } from '../supportCardComparison';

describe('Multi-card comparison uses the chosen LB and separates Uniques', () => {
  const fuku = gameMaster.supportCards.find(({ id }) => id === 'card_30078');
  it('matches Matikanefukukitaru in MLB and 1LB without modifying the card', () => {
    expect(compareSupportEffect(fuku, 4, 50, 'initialStats', 'Stamina')).toEqual({ base: 30, extra: 0, total: 30 });
    expect(compareSupportEffect(fuku, 1, 35, 'initialStats', 'Stamina')).toEqual({ base: 15, extra: 0, total: 15 });
    expect(compareSupportEffect(fuku, 4, 50, 'moodEffect')).toEqual({ base: 30, extra: 15, total: 45 });
    expect(compareSupportEffect(fuku, 1, 35, 'failureProtection')).toEqual({ base: 0, extra: 10, total: 10 });
  });
  it('uses a separate preview per facility and limits Friendship to its type', () => {
    const speed = estimateReferenceTraining(fuku, 4, 50, 'Speed', true);
    const ordinary = estimateReferenceTraining({ ...fuku, cardType: 'Friend' }, 4, 50, 'Speed', true);
    expect(speed.Speed).toBeGreaterThan(ordinary.Speed);
    expect(estimateReferenceTraining(fuku, 4, 50, 'Speed', false).Speed).toBeLessThanOrEqual(speed.Speed);
    expect(estimateReferenceTraining(fuku, 4, 50, 'Wit', true)).toEqual(
      estimateReferenceTraining({ ...fuku, cardType: 'Friend' }, 4, 50, 'Wit', true)
    );
  });
});
