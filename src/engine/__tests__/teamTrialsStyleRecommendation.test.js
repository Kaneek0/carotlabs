import { describe, expect, it } from 'vitest';
import { recommendTeamTrialsTrainingStyle } from '../teamTrialsStyleRecommendation';

const mkUma = (id, name, aptitude, distance = { Sprint: 'A' }) => ({
  id, name, styleAptitude: aptitude, distanceAptitude: distance, surfaceAptitude: { Turf: 'A' },
});
const a = mkUma('uma_a', 'Alpha', { FrontRunner: 'A', PaceChaser: 'A' });
const b = mkUma('uma_b', 'Beta', { FrontRunner: 'A', PaceChaser: 'A' });
const alt = mkUma('uma_alt', 'Alpha', { FrontRunner: 'A', PaceChaser: 'A' });
const weak = mkUma('uma_weak', 'Weak', { EndRunner: 'B' });
const card = (id, name, style) => ({ id, name, favored: style });
const f = card('f', 'Front Support (SSR)', 'FrontRunner');
const p = card('p', 'Pace Support (SSR)', 'PaceChaser');
const conflict = card('self','Alpha (SSR)','FrontRunner');
const dup = card('dupe','Front Support (SR)','FrontRunner');
const umas = [a, b, alt, weak];
const cards = [f, p, conflict, dup];
const mockEngine = {
  repo: { getUma: (id) => umas.find(u => u.id === id), getSupportCard: (id) => cards.find(c => c.id === id) },
  calculateUmaSuitability: () => 100,
  scoreCardForBuild: (instance, master, { style }) => ({
    score: (style === master.favored ? 300 : 50) * (1 + (instance.uncapLevel || 0) / 4),
  }),
};
const owned = (list) => list.map((u) => ({ umaId: u.id, starUnlock: 3, potentialLevel: 3 }));
const support = (...list) => list.map((c) => ({ cardId: c.id, uncapLevel: 4, cardLevel: 50 }));
const recommend = (ownedUmas, ownedCards) => recommendTeamTrialsTrainingStyle(mockEngine, { ownedUmas, ownedCards }, 'scenario_grandmasters');

describe('Team Trials inventory training style recommendation', () => {
  it('uses real owned skill/card scoring rather than a fixed style', () => {
    expect(recommend(owned([a,b]), support(f)).best.style).toBe('FrontRunner');
    expect(recommend(owned([a,b]), support(p)).best.style).toBe('PaceChaser');
  });
  it('counts each character once, excludes B aptitude and covers eligible divisions', () => {
    const r = recommend(owned([a,b,alt,weak]),support(f));
    expect(r.best.readyCount).toBe(2);
    expect(r.best.divisionCount).toBe(1);
    expect(r.rankings.find(x => x.style === 'EndRunner').readyCount).toBe(0);
  });
  it('excludes self-support and duplicate support character, counts empty own slots as zero', () => {
    const r = recommend(owned([a]),support(f,conflict,dup));
    expect(r.best.examples[0].cardCount).toBe(1);
    expect(r.best.examples[0].cards.map(c=>c.id)).toEqual(['dupe']);
    expect(r.best.cardScore).toBe(120);
  });
  it('does not invent recommendations for incomplete inventory or ineligible aptitudes', () => {
    expect(recommend([],support(f)).reason).toBe('inventory');
    expect(recommend(owned([a]),[]).best).toBeNull();
    expect(recommend(owned([weak]),support(f)).reason).toBe('aptitudes');
  });
  it('is deterministic and does not mutate inventory', () => {
    const ownedUmas = Object.freeze(owned([a,b]).map(Object.freeze));
    const ownedCards = Object.freeze(support(p).map(Object.freeze));
    expect(recommend(ownedUmas,ownedCards)).toEqual(recommend(ownedUmas,ownedCards));
  });
});
