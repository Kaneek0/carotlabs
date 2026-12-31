import { beforeAll, describe, expect, it } from 'vitest';
import { loadSkillMetaData, setEvolvedSkillsData, lookupSkillMeta, evaluateSkillFit } from '../skills/classify';
import { recommendSkillsForBuild, scoreCardSkillSynergy } from '../skills/recommend';
import { buildSimulatorSkillPlan } from '../skills/purchasePlan';
import evolved from '../../data/evolved_skills_data.json';
import master from '../../data/game_master.json';

beforeAll(async () => { await loadSkillMetaData(); setEvolvedSkillsData(evolved); });
const distances = ['Sprint', 'Mile', 'Medium', 'Long'];
const styles = ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner'];
const styleLabels = ['Front Runner', 'Pace Chaser', 'Late Surger', 'End Closer'];
const names = [...distances.flatMap(d => [d+' Corners ○', d+' Straightaways ○']), ...styleLabels.flatMap(s => [s+' Corners ○', s+' Straightaways ○']), 'Professor of Curvature', 'Changing Gears', 'Killer Tunes', 'Lie in Wait'];
const allowed = (name, context) => {
  const m = lookupSkillMeta(name);
  return !m || ((!m.distances || m.distances.includes(context.distance)) &&
    (!m.styles || m.styles.includes(context.style)) && (!m.surface || m.surface === context.surface));
};

describe('Simulator exact race profiles', () => {
  it('does not show Mile-only or other style skills in Medium / Pace Chaser', () => {
    const ctx = { distance:'Medium', style:'PaceChaser', surface:'Turf', goalMode:'career' };
    const {prioritySkills} = recommendSkillsForBuild({...ctx, includeAllCandidates:true,
      uma:{name:'Test', innateSkills:['Mile Corners ○','Medium Corners ○','Late Surger Corners ○','Pace Chaser Corners ○']},
      deckCards:[{master:{name:'Test card',hints:['Mile Straightaways ○','Medium Straightaways ○','Professor of Curvature'],goldSkillInfo:{goldSkillStatus:'guaranteed',goldSkills:['Changing Gears','Killer Tunes']}}}]});
    const all = buildSimulatorSkillPlan(prioritySkills,ctx).all.map(s=>s.skillName);
    expect(all).toEqual(expect.arrayContaining(['Medium Corners ○','Medium Straightaways ○','Pace Chaser Corners ○','Professor of Curvature','Killer Tunes']));
    expect(all).not.toEqual(expect.arrayContaining(['Mile Corners ○']));
    expect(all).not.toContain('Mile Straightaways ○');
    expect(all).not.toContain('Changing Gears');
    expect(all).not.toContain('Late Surger Corners ○');
  });
  for(const distance of distances) for(const style of styles) for(const surface of ['Turf','Dirt']) {
    it(`${distance} / ${style} / ${surface}: exact distance and style across purchase views`, () => {
      const ctx={distance,style,surface,goalMode:'career'};
      const deckCards=[{master:{name:'Mixed hints',hints:names, goldSkillInfo:{goldSkillStatus:'guaranteed',goldSkills:['Changing Gears','Killer Tunes']}}}];
      for(const goalMode of ['career','team_trials','parents','champions_meeting']) {
        const context={...ctx,goalMode};
        const {prioritySkills}=recommendSkillsForBuild({...context,includeAllCandidates:true,uma:{name:'Test',innateSkills:names,awakeningSkills:[{potentialLevel:5,skillName:'Changing Gears',isGold:true}]},umaInstance:{potentialLevel:1},deckCards});
        const plan=buildSimulatorSkillPlan(prioritySkills,context);
        for(const skill of [...plan.all,...plan.priorities]) {
          expect(allowed(skill.skillName,ctx),skill.skillName).toBe(true);
          expect(skill.partialDistance, skill.skillName).not.toBe(true);
        }
        expect(plan.all.some(s=>s.skillName===distance+' Corners ○')).toBe(true);
        expect(plan.all.some(s=>s.skillName===styleLabels[styles.indexOf(style)]+' Straightaways ○')).toBe(true);
      }
      const strict=scoreCardSkillSynergy(deckCards[0].master,distance,style,surface,'career',{strictDistance:true});
      expect(strict.matchedHints.every(h=>allowed(h.skillName,ctx)&&!h.isPartialDistance)).toBe(true);
    });
  }
  it('sweeps real hints, event Golds and native/Awakening skills from the bundled master', () => {
    const deckCards=master.supportCards.map(master=>({master}));
    const uma={name:'Catalog',innateSkills:[...new Set(master.umas.flatMap(u=>u.innateSkills||[]))],
      awakeningSkills:master.umas.flatMap(u=>u.awakeningSkills||[]).map(({evolvedSkills: _evolvedSkills,...s})=>s)};
    const leaks=[];
    for(const distance of distances) for(const style of styles) for(const surface of ['Turf','Dirt']) {
      const context={distance,style,surface,goalMode:'career'};
      const {prioritySkills}=recommendSkillsForBuild({...context,includeAllCandidates:true,uma,deckCards});
      for(const s of prioritySkills) if(!allowed(s.skillName,context)||s.partialDistance) leaks.push([distance,style,surface,s.skillName]);
    }
    expect(leaks).toEqual([]);
  }, 20000);
  it('validates actual character variants and their evolution labels against all 32 profiles', () => {
    const leaks=[];
    for (const uma of master.umas) for (const distance of distances) for (const style of styles) for(const surface of ['Turf','Dirt']) {
      const context={distance,style,surface,goalMode:'career'};
      const {prioritySkills}=recommendSkillsForBuild({...context,includeAllCandidates:true,uma,umaInstance:{potentialLevel:5},deckCards:[]});
      for(const s of prioritySkills) {
        if(!allowed(s.skillName,context)||s.partialDistance||s.evolvedSkill&&!allowed(s.evolvedSkill.name,context)) leaks.push([uma.name,distance,style,surface,s.skillName,s.evolvedSkill?.name]);
      }
      const plan=buildSimulatorSkillPlan(prioritySkills,context);
      expect(plan.priorities.every(s=>!s.conditionalEvolution)).toBe(true);
    }
    expect(leaks).toEqual([]);
  },30000);
  it('does not show an incompatible evolution as the label of a compatible base', () => {
    const context={distance:'Medium',style:'PaceChaser',surface:'Turf'};
    const uma={name:'Fixture',awakeningSkills:[{potentialLevel:3,skillName:'Killer Tunes',isGold:true,evolvedSkills:[{name:'Changing Gears',conditionsText:'test fixture'}]}]};
    const {prioritySkills}=recommendSkillsForBuild({...context,uma,umaInstance:{potentialLevel:5},deckCards:[],includeAllCandidates:true});
    expect(prioritySkills.find(s=>s.skillName==='Killer Tunes')?.evolvedSkill).toBeNull();
    expect(prioritySkills.some(s=>s.skillName==='Changing Gears')).toBe(false);
  });
  it('labels evolution-only options as conditional and never prioritizes an incompatible base', () => {
    const context={distance:'Medium',style:'PaceChaser',surface:'Turf'};
    const uma={name:'Fixture',awakeningSkills:[{potentialLevel:3,skillName:'Changing Gears',isGold:true,evolvedSkills:[{name:'Killer Tunes',conditionsText:'test fixture'}]}]};
    const {prioritySkills}=recommendSkillsForBuild({...context,uma,umaInstance:{potentialLevel:5},deckCards:[],includeAllCandidates:true});
    const plan=buildSimulatorSkillPlan(prioritySkills,context);
    expect(plan.all.find(s=>s.skillName==='Killer Tunes')).toMatchObject({conditionalEvolution:true,baseSkillName:'Changing Gears'});
    expect(plan.all.some(s=>s.skillName==='Changing Gears')).toBe(false);
    expect(plan.priorities.some(s=>s.skillName==='Killer Tunes')).toBe(false);
  });
  it('retains the explicit neighboring-distance opt-in for analytical comparison only', () => {
    const ctx={distance:'Medium',style:'PaceChaser',surface:'Turf'};
    expect(evaluateSkillFit('Mile Corners ○',{...ctx,allowPartialDistance:true,strictDistance:false})?.isPartialDistance).toBe(true);
    expect(evaluateSkillFit('Mile Corners ○',{...ctx,strictDistance:true})).toBeNull();
  });
});
