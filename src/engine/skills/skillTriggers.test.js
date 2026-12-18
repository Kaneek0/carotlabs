import { beforeAll, describe, expect, it } from 'vitest';
import skillData from '../../data/skill_meta.json';
import { loadSkillMetaData } from './classify';
import { buildGametoraSkillGuide } from './gametoraGuide';
import { describeSkillTrigger } from './skillTriggers';

beforeAll(() => loadSkillMetaData());

describe('Documented race skill triggers', () => {
  it('distinguishes phase, strategy, a random point, and a crowded peloton', () => {
    expect(buildGametoraSkillGuide('Hydrate').conditionSummary).toBe(
      'Correndo como Pace Chaser · Em um ponto sorteado no meio da corrida'
    );
    expect(buildGametoraSkillGuide('Calm in a Crowd').conditionSummary).toBe(
      'Durante o meio da corrida · Quando cercada por outras corredoras'
    );
    expect(describeSkillTrigger(skillData.byId['202071'].condition).summary).toContain(
      'Entre 40% e 80% do pelotão, contando da frente'
    );
  });

  it('keeps each OR branch separate, combining both bounds only within its own branch', () => {
    const result = describeSkillTrigger({
      raw: 'distance_rate>=50&order==1&bashin_diff_behind<=1@distance_rate>=50&order==2&is_overtake==1',
    }).summary;
    expect(result.split(' OU ')).toEqual([
      '(A partir de 50% da prova · Em 1º lugar · Com uma corredora a até 1 corpo atrás)',
      '(A partir de 50% da prova · Em 2º lugar · Enquanto ultrapassa outra corredora)',
    ]);
    expect(describeSkillTrigger({raw: 'order>=2&order<=5'}).summary).toBe('Entre o 2º e o 5º lugar');
    expect(describeSkillTrigger({raw: 'remain_distance<=778&remain_distance>=776'}).summary)
      .toBe('Entre 776 e 778 m para a chegada');
    expect(describeSkillTrigger({raw: 'distance_diff_top_float<=25'}).summary).toContain('2,5 m');
  });

  it('does not strip a verified precondition or invent one for an ambiguous term', () => {
    const certainVictory = describeSkillTrigger(skillData.byId['110031'].condition).summary;
    expect(certainVictory).toContain('Antes de ativar:');
    expect(certainVictory).toContain('pelo menos 2 s');
    expect(certainVictory).toContain('gatilho: Na reta final');
    expect(describeSkillTrigger({ raw: 'always==1&unknown_rule==7' })).toEqual({
      summary: 'Sem exigência de posição ou trecho · Regra técnica: unknown_rule==7',
      unmappedTerms: ['unknown_rule'],
    });
    expect(buildGametoraSkillGuide('__missing__').conditionSummary).toBe('Gatilho não detalhado nos metadados.');
  });

  it('gives a usable or explicitly technical trigger for every catalog skill with raw conditions', () => {
    const mapped = Object.values(skillData.byId).filter((s) => s.condition?.raw);
    expect(mapped.length).toBeGreaterThan(2100);
    for (const skill of mapped) expect(describeSkillTrigger(skill.condition).summary).toBeTruthy();
  });
});
