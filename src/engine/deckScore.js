// Technical points never include popularity. The meta index is a separate tie-breaker.
export function scoreDeckComponents({ training = 0, synergy = 0, coverage = 0,
  link = 0, adjustment = 0, synergyWeight = 0.9 } = {}) {
  return Math.round(training + synergy * synergyWeight + coverage + link + adjustment);
}

export function cardTechnicalPoints(card, synergyWeight = 0.9) {
  return (card.trainingScore || 0) + (card.synergyScore || 0) * synergyWeight +
    (card.eventAdjustment ?? card.explanation?.breakdown?.events ?? 0) + (card.aptitudeBonus || 0);
}

export function deckCardAdjustment(cards) {
  return cards.reduce((sum, card) => sum + (card.eventAdjustment ?? card.explanation?.breakdown?.events ?? 0) + (card.aptitudeBonus || 0), 0);
}
