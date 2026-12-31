import { beforeAll, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { buildCardPortfolioProfile, analyzeDeckPortfolio } from '../deckPortfolio';
import { rankDeckSwapCards } from '../deckSwapRanking';
import { evaluateSkillFit } from '../SkillRecommender';

const context = { distance: 'Long', style: 'PaceChaser', surface: 'Turf', goalMode: 'career', targetStamina: 650 };
const card = (id, status, goldSkills, hints = [], extra = {}) => ({
  id, name: id, rarity: 'SSR', cardType: 'Stamina', hints,
  goldSkillInfo: { goldSkillStatus: status, goldSkills, ...extra },
});
const entry = master => ({ cardId: master.id, master });
const recoverySkill = 'Swinging Maestro';
const speedSkill = 'Professor of Curvature';
const portfolio = (...cards) => analyzeDeckPortfolio({ ...context, deckCards: cards.map(entry) });

describe('Deck portfolio reward certainty', () => {
  let repo;
  beforeAll(async () => { repo = new GameRepository(); await repo.init(); });

  it('excludes an RNG Gold from scored coverage without hiding the compatible reward', () => {
    const guaranteed = card('certain', 'guaranteed', [recoverySkill]);
    const rng = card('random', 'rng_skill', [recoverySkill]);
    const role = evaluateSkillFit(recoverySkill, { ...context, isGoldHint: true }).role;
    const certain = portfolio(guaranteed);
    const uncertain = portfolio(rng);
    expect(certain.covered).toContain(role);
    expect(uncertain.covered).not.toContain(role);
    expect(uncertain.missing).toContain(role);
    expect(uncertain.conditionalRoles).toContain(role);
    expect(uncertain.conditionalSkills).toEqual([expect.objectContaining({ skillName: recoverySkill, conditional: true })]);
    expect(uncertain.roleCounts[role]).toBe(0);
    expect(certain.netAdjustment).toBeGreaterThan(uncertain.netAdjustment);
    expect(portfolio(rng, guaranteed).conditionalRoles).not.toContain(role);
  });

  it('does not score mutually exclusive alternative Gold rewards or uncertain duplicates', () => {
    const a = card('alternative', 'guaranteed', [recoverySkill, speedSkill]);
    const b = card('rng', 'rng_chain_and_skill', [recoverySkill]);
    const c = card('certain', 'guaranteed', [recoverySkill]);
    const result = portfolio(a,b);
    expect(result.conditionalSkills).toHaveLength(3);
    expect(result.covered).toEqual([]);
    expect(result.duplicatePenalty).toBe(0);
    expect(portfolio(b,c).duplicates).toEqual([]);
    expect(portfolio(c, card('other', 'guaranteed', [recoverySkill])).duplicatePenalty).toBeLessThan(0);
  });

  it('keeps independent white hints but normalizes Gold name duplication and handles missing status conservatively', () => {
    const rnd = card('rnd','rng_skill',[recoverySkill], ['Corner Recovery \t', recoverySkill + ' ']);
    const p = buildCardPortfolioProfile(rnd,context);
    expect(p.skills.filter(s => s.conditional)).toHaveLength(1);
    expect(p.skills.find(s => s.skillName.includes('Corner Recovery'))).toMatchObject({ conditional:false });
    expect(portfolio(rnd).conditionalRoles).toHaveLength(0);
    expect(portfolio(card('unknown','none',[recoverySkill])).covered).toEqual([]);
    expect(portfolio(card('contradict','guaranteed',[recoverySkill],[],{chainBreakRisk:true})).covered).toEqual([]);
  });

  it('audits every real RNG Gold card in all 32 profile combinations', () => {
    const rngCards = repo.getAllSupportCards().filter(c => c.goldSkillInfo?.isGoldRng);
    expect(rngCards).toHaveLength(34);
    let applicable = 0;
    for (const c of rngCards) for (const distance of ['Sprint','Mile','Medium','Long'])
      for (const style of ['FrontRunner','PaceChaser','LateBloomer','EndRunner']) for(const surface of ['Turf','Dirt']) {
        const p = buildCardPortfolioProfile(c, {...context,distance,style,surface});
        const gold = p.skills.filter(s => s.isGold);
        applicable += gold.length;
        expect(gold.every(s => s.conditional)).toBe(true);
        expect(p.roles.every(r => p.skills.some(s => s.role === r && !s.conditional))).toBe(true);
      }
    expect(applicable).toBeGreaterThan(34);
  });

  it('uses corrected coverage in the simulator card swap rank, not just an isolated profile', () => {
    const current = card('current','none',[]);
    const certain = card('certain','guaranteed',[recoverySkill]);
    const random = card('random','rng_skill',[recoverySkill]);
    const map = new Map([current,certain,random].map(c => [c.id,c]));
    const slot = cardId => ({ cardId, bayNumber:1, trainingScore:100, synergyScore:0 });
    const swaps = rankDeckSwapCards({
      repo: { getSupportCard:id => map.get(id) }, slots:[slot(current.id)], targetSlot:slot(current.id),
      candidates:[slot(random.id),slot(certain.id)], context, currentScore:100,
    });
    expect(swaps.map(s=>s.cardId)).toEqual(['certain','random']);
    expect(swaps[0].projectedDeckScore).toBeGreaterThan(swaps[1].projectedDeckScore);
  });
});
