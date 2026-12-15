export function scoreDeckComponents({ training = 0, synergy = 0, coverage = 0,
  link = 0, meta = 0, synergyWeight = 0.9 } = {}) {
  return Math.round(training + synergy * synergyWeight + coverage + link + meta);
}
