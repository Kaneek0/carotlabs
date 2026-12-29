import { describe, it, expect } from 'vitest';
import game from '../../data/game_master.json';
import snapshot from '../../data/team_trials_parent_usage.json';
import { buildCoreParentRecommendations } from '../skills/parents';
import { buildTeamTrialsUmaGuide } from '../skills/teamTrialsGuide';
import { resolveTeamTrialsParentMeta, rankTeamTrialsParentEntries } from '../skills/teamTrialsParentMeta';

const getUma = (id) => game.umas.find((uma) => uma.id === id);
const context = (umaId = 'uma_106101', overrides = {}) => ({
  uma: getUma(umaId),
  surface: 'Turf',
  distance: 'Sprint',
  style: 'PaceChaser',
  scenario: game.scenarios.find((s) => s.id === 'scenario_grandmasters'),
  allUmas: game.umas,
  allCards: game.supportCards,
  recommendedDeck: [],
  prioritySkills: [],
  ownedUmas: [],
  ownedParents: [],
  ...overrides,
});
const parentFixture = (umaId, source = 'owned') => ({
  id: 'p-' + umaId + '-' + source,
  umaId,
  source,
  blueStat: 'Power',
  blueStars: 3,
  pinkAptitude: 'Sprint',
  pinkStars: 3,
  uniqueStars: 3,
  whiteSparks: [],
  legacyOrigin: [],
});

describe('Observed Team Trials parent usage', () => {
  it('contains 1,500 complete anonymous Top 100 Global builds and exactly two direct parents per build', () => {
    expect(snapshot.teams).toBe(100);
    expect(snapshot.builds).toBe(1500);
    expect(snapshot.knownBuilds).toBe(1500);
    expect(snapshot.directPositions).toEqual([10, 20]);
    expect(JSON.stringify(snapshot)).not.toContain('viewer_id');
    const divisionGroups = ['1','2','3','4','5'].map((k) => snapshot.groups[k]);
    expect(divisionGroups.map((group) => group.knownBuilds)).toEqual([300,300,300,300,300]);
    for (const group of Object.values(snapshot.groups)) {
      expect(group.knownBuilds).toBeLessThanOrEqual(group.builds);
      expect(group.parents.reduce((sum,row) => sum + row[1], 0)).toBe(group.knownBuilds * 2);
      for (const [umaId, count, purchased] of group.parents) {
        expect(getUma(umaId)).toBeTruthy();
        expect(count).toBeLessThanOrEqual(group.knownBuilds);
        if (purchased != null) expect(purchased).toBeLessThanOrEqual(count);
      }
    }
  });

  it('uses Sprint Pace Chaser cohort for King Halo rather than pooling styles', () => {
    const result = resolveTeamTrialsParentMeta(context());
    expect(result.metadata.scope).toBe('style');
    expect(result.metadata.knownBuilds).toBe(126);
    expect(result.entries.get('uma_100702')).toEqual({
      count: 90, sampleSize: 126, percent: 71.4, inheritedSkillCount: 88, inheritedSkillName: '564 Escapades',
    });
    expect(result.entries.get('uma_101401')).toMatchObject({
      count: 33, sampleSize: 126, percent: 26.2, inheritedSkillCount: 11, inheritedSkillName: 'Victoria por plancha ☆',
    });
    const guide = buildTeamTrialsUmaGuide({ ...context(), divisionLabel: 'Sprint' });
    expect(guide.parents.map((p) => p.umaId)).toEqual(['uma_100702', 'uma_101401']);
    expect(guide.parentMeta.scope).toBe('style');
    expect(guide.parentMeta.borrowWarning).toBeTruthy();
    expect(guide.inheritedUltimates[0].uniqueSkillName).toBe('564 Escapades');
    expect(guide.alternativeParents.some((p) => p.umaId === 'uma_100601')).toBe(true);
    expect(guide.actionSteps[1].description).toContain('RUN! RUIN! LAUNCHER!');
  });

  it('keeps most used Parent and selects an exact owned alternative if a borrow is necessary', () => {
    const core = buildCoreParentRecommendations(context('uma_106101', {
      goalMode: 'team_trials',
      ownedUmas: [{ umaId: 'uma_100601', starUnlock: 3 }],
      ownedParents: [parentFixture('uma_100701'), parentFixture('uma_100602')],
    }));
    expect(core.parents[0].umaId).toBe('uma_100702');
    expect(core.parents[0].owned).toBe(false); // Red Strife is not the Summer outfit.
    expect(core.parents[0].savedParent).toBeNull();
    expect(core.parents[1].umaId).toBe('uma_100601');
    expect(core.parents[1].owned).toBe(true);
    expect(core.parents[1].savedParent).toBeNull(); // Ashen Miracle is not Starlight Beat.
    expect(core.parentMeta.borrowWarning).toBeNull();
    expect(core.alternativeParents[0].umaId).toBe('uma_101401');
  });

  it('never uses any outfit of the target character as Parent or saved Parent', () => {
    const core = buildCoreParentRecommendations(context('uma_100701', {
      goalMode:'team_trials', distance:'Long', style:'EndRunner',
      ownedParents:[parentFixture('uma_100702')],
    }));
    expect(core.parents.every((p) => p.uma.name !== 'Gold Ship')).toBe(true);
    expect(core.inheritedUltimates.every((p) => p.umaName !== 'Gold Ship')).toBe(true);
    expect(core.savedParentsMatch).toHaveLength(0);
  });

  it('does not give an Essential Unique label merely for parent frequency', () => {
    const contextual = resolveTeamTrialsParentMeta(context());
    const entries = rankTeamTrialsParentEntries(contextual, context());
    const oguri = entries.find((e) => e.umaId === 'uma_100601');
    expect(oguri.observedUsage.count).toBe(24);
    expect(oguri.recommendInherited).toBe(false);
    expect(oguri.priority).not.toBe('Essencial');
    expect(entries.find((e) => e.umaId === 'uma_100702').recommendInherited).toBe(true);
  });

  it('prefers same trainee with adequate sample, labels division fallback and handles no observed data', () => {
    const source = {
      ...snapshot,
      groups: {
        '1|2|106101': { builds:3, knownBuilds:3, parents: [] },
        '1|2': { builds:30, knownBuilds:25, parents: [['uma_100702',20,19]] },
        '1': { builds:300, knownBuilds:300, parents: [['uma_100702',216,212]] },
      },
    };
    expect(resolveTeamTrialsParentMeta(context(), source).metadata.scope).toBe('style');
    source.groups['1|2|106101'].knownBuilds = 20;
    expect(resolveTeamTrialsParentMeta(context(), source).metadata.scope).toBe('trainee');
    delete source.groups['1|2|106101'];
    delete source.groups['1|2'];
    expect(resolveTeamTrialsParentMeta(context(), source).metadata.scope).toBe('division');
    const editorial = resolveTeamTrialsParentMeta(context('uma_106101', { distance:'Medium', surface:'Dirt' }), source);
    expect(editorial.metadata.scope).toBe('editorial');
    expect(editorial.entries.size).toBe(0);
  });

  it('leaves Career recommendation mode editorial with no observed fields', () => {
    const core = buildCoreParentRecommendations(context('uma_106101', { goalMode:'career' }));
    expect(core.parentMeta).toBeUndefined();
    expect(core.parents.every((p) => p.observedUsage === undefined)).toBe(true);
    expect(core.parents.every((p) => p.umaId !== 'uma_100702')).toBe(true);
  });
});
