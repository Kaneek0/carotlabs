import { beforeAll,describe,expect,it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { CM_EDITIONS,CM_STYLES } from '../../data/championsMeetingEditions';
import { cmEssentialGroups,cmEssentialSources,cmAptitudeTargets } from '../cmEssentialSkills';
import { createCmRacePreset } from '../cmRacePreset';
import { calculateDynamicCmBuild,cmSkillCompatible } from '../dynamicCmGuide';
import { lookupSkillMeta } from '../SkillRecommender';
import { createRaceLabSetup } from '../raceLabSetup';
import { RACE_SKILLS,raceMessage } from '../umalatorRace';

describe('CM essential skills and recommended race handoff',()=>{
  let repo;
  const aries=CM_EDITIONS.find(e=>e.number===24);
  const ids=(edition,style,group)=>cmEssentialGroups(edition,style).find(g=>g.id===group)?.options.map(m=>m.id)||[];
  beforeAll(async()=>{repo=new GameRepository();await repo.init();});
  it('prioritizes correct acceleration on the Kyoto back straight and not late-corner carryover',()=>{
    expect(ids(aries,'FrontRunner','accel')).toEqual(['900681','910201']);
    expect(ids(aries,'Runaway','runaway')).toEqual(['202051']);
    expect(ids(aries,'PaceChaser','accel')).toEqual(['202481','202482']);
    expect(ids(aries,'LateBloomer','accel')).toEqual(['202421','202422']);
    expect(ids(aries,'EndRunner','accel')).toEqual(['200641','200642']);
    expect(ids(aries,'FrontRunner','accel')).not.toContain('900201');
    expect(ids(CM_EDITIONS.find(e=>e.number===23),'FrontRunner','accel')).toContain('900201');
    for(const [style] of CM_STYLES){
      const greens=ids(aries,style,'greens');
      expect(greens).toContain('200012');
      expect(greens).toContain('200172');
      expect(greens).not.toContain('200192');
    }
  });
  it('recalculates exact distance/style families for projected and confirmed editions',()=>{
    for(const edition of CM_EDITIONS){
      for(const [style] of CM_STYLES){
        const list=cmEssentialGroups(edition,style);
        expect(list.length).toBeGreaterThan(2);
        expect(list.every(g=>g.options.every(m=>cmSkillCompatible(m,edition,style)))).toBe(true);
      }
    }
  });
  it('marks expected aptitude targets and actual lower grade gaps',()=>{
    const uma=repo.getUma('uma_100201');
    const ranks=cmAptitudeTargets(aries,'Runaway',uma);
    expect(ranks[0]).toMatchObject({axis:'Distância',label:'Long',rank:'E',minimum:'A',target:'S',correction:true});
    expect(ranks[1]).toMatchObject({label:'Turf',target:'A'});
    expect(ranks[2]).toMatchObject({rank:'A',label:'Front Runner (Runaway)',target:'A'});
  });
  it('recognizes native Encroaching Shadow, not a Gold that another Uma cannot get',()=>{
    const cb=repo.getUma('uma_105701');
    expect(cmEssentialSources(lookupSkillMeta('200641'),{repo,uma:cb,ownedUmas:[{umaId:cb.id,potentialLevel:5}]}).status).toBe('native');
    expect(cmEssentialSources(lookupSkillMeta('200641'),{repo,uma:cb,ownedUmas:[{umaId:cb.id,potentialLevel:1}]}).status).toBe('locked');
    expect(cmEssentialSources(lookupSkillMeta('200641'),{repo,uma:repo.getUma('uma_100701')}).status).toBe('otherUma');
    const source=cmEssentialSources(lookupSkillMeta('900681'),{repo,uma:repo.getUma('uma_102001')});
    expect(source.sources.join(' ')).toContain('Kitasan Black');
  });
  it('sends editable recommended stats, aptitudes and nonduplicate compatible skill IDs, not another Uma’s unique',()=>{
    const uma=repo.getUma('uma_105701');
    const ownedUmas=[{umaId:uma.id,potentialLevel:5,starUnlock:3}];
    const build=calculateDynamicCmBuild({repo,edition:aries,style:'EndRunner',scenarioId:'scenario_grandmasters',uma,ownedUmas,reference:true});
    const preset=createCmRacePreset({repo,edition:aries,uma,style:'EndRunner',build,ownedUmas});
    expect(preset.stats.stamina).toBe(build.context.target.Stamina);
    expect(preset.aptitudes).toEqual({surface:'A',distance:'S',style:'A'});
    expect(preset.skillIds).toContain('200641');
    expect(preset.skillIds).not.toContain('200642');
    expect(preset.skillIds.every(id=>RACE_SKILLS.has(id)&&cmSkillCompatible(lookupSkillMeta(id),aries,'EndRunner'))).toBe(true);
    expect(new Set(preset.skillIds.map(id=>RACE_SKILLS.get(id).group)).size).toBe(preset.skillIds.length);
    expect(createRaceLabSetup({revision:2},{editionNumber:24,umaId:uma.id,style:'EndRunner',preset}).preset).toEqual(preset);
    const msg=raceMessage(aries,[{...preset,uma},{...preset,uma}]);
    expect(msg.data.uma1.stamina).toBe(preset.stats.stamina);
    expect(msg.data.uma1.distanceAptitude).toBe('S');
    expect([...msg.data.uma1.skills.values()]).toContain('200641');
  },30000);
  it('keeps festive miracle three-recovery plan specific to Pisces',()=>{
    const edition=CM_EDITIONS.find(e=>e.number===23),uma=repo.getUma('uma_100602');
    const preset=createCmRacePreset({repo,edition,uma,style:'PaceChaser'});
    expect(preset.skillIds).toEqual(expect.arrayContaining(['201571','201352','200352']));
    expect(preset.skillIds.filter(id=>lookupSkillMeta(id)?.effects?.some(e=>e.type===9&&e.value>0))).toHaveLength(3);
  });
});
