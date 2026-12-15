import { beforeAll, expect, it } from 'vitest';
import { loadSkillMetaData } from '../skills/classify';
import { recommendSkillsForBuild } from '../skills/recommend';
import { buildSimulatorSkillPlan } from '../skills/purchasePlan';

beforeAll(async () => { await loadSkillMetaData(); });

const make = (skillName, role, fitScore, acquisition, extra = {}) => ({
  skillName, role, fitScore, acquisition, ...extra,
});

it('prioritizes recovery only with tight stamina, with base SP and no blocked or duplicate options', () => {
  const skills = [
    make('Assinatura', 'Única (Signature)', 120, 'unique'),
    make('Awakening não disponível', 'Velocidade', 118, 'locked'),
    make('Swinging Maestro', 'Recuperação', 97, 'event'),
    make('Corner Recovery ○', 'Recuperação', 88, 'hint'),
    make('Groundwork', 'Aceleração', 92, 'hint', { groupId: '20' }),
    make('Alternativa mesma linha', 'Aceleração', 86, 'hint', { groupId: '20160' }),
    make('Velocidade compatível', 'Velocidade', 89, 'innate'),
    make('Distância parcial', 'Velocidade', 110, 'hint', { partialDistance: true }),
  ];
  const result = buildSimulatorSkillPlan(skills, { distance: 'Long', style: 'PaceChaser', targetStamina: 700 });
  const names = result.priorities.map((skill) => skill.skillName);
  expect(names.slice(0, 3)).toEqual(['Swinging Maestro', 'Groundwork', 'Velocidade compatível']);
  expect(names).not.toContain('Alternativa mesma linha');
  expect(names).not.toContain('Awakening não disponível');
  expect(names).not.toContain('Distância parcial');
  expect(names).not.toContain('Assinatura');
  expect(result.priorities[0].baseCost).toBe(170);
  expect(result.all).toHaveLength(skills.length);
  const comfortable = buildSimulatorSkillPlan(skills, { distance: 'Sprint', targetStamina: 1200 });
  expect(comfortable.needsRecovery).toBe(false);
  expect(comfortable.priorities.some((skill) => skill.role === 'Recuperação')).toBe(false);
});

it('uses the available hint over a locked Awakening and distinguishes RNG from guaranteed events', () => {
  const result = recommendSkillsForBuild({
    uma: { name: 'Teste', awakeningSkills: [{ potentialLevel: 5, skillName: 'Groundwork' }] },
    umaInstance: { potentialLevel: 1 },
    deckCards: [
      { master: { name: 'Carta de teste', hints: ['Groundwork'],
        goldSkillInfo: { goldSkillStatus: 'rng_skill', goldSkills: ['Swinging Maestro'] } } },
      { master: { name: 'Carta garantida', hints: [],
        goldSkillInfo: { goldSkillStatus: 'guaranteed', goldSkills: ['Professor of Curvature'] } } },
    ],
    distance: 'Long', style: 'FrontRunner', surface: 'Turf', includeAllCandidates: true,
  }).prioritySkills;
  expect(result.find((s) => s.skillName === 'Groundwork')).toMatchObject({
    unlocked: true, acquisition: 'hint', sources: ['Awakening Lv5', 'Carta de teste'],
  });
  expect(result.find((s) => s.skillName === 'Swinging Maestro').acquisition).toBe('rng');
  expect(result.find((s) => s.skillName === 'Professor of Curvature').acquisition).toBe('event');
});

it('does not pretend a recovery skill exists when there is a stamina gap in this deck', () => {
  const plan = buildSimulatorSkillPlan([], { distance: 'Long', targetStamina: 600 });
  expect(plan.recoveryGap).toBe(true);
  expect(plan.priorities).toHaveLength(0);
});
