import {beforeAll,describe,expect,it} from 'vitest';
import { GameRepository } from '../GameRepository';
import { CM_EDITIONS,CM_STYLES } from '../../data/championsMeetingEditions';
import { personalizedCmEssentialGroups,cmEssentialSources,cmSkillAvailable } from '../cmEssentialSkills';
import { rankCmInheritedSkills,calculateDynamicCmBuild } from '../dynamicCmGuide';
import { lookupSkillMeta } from '../SkillRecommender';
import { createCmRacePreset } from '../cmRacePreset';

describe('CM source eligibility and inheritance priorities',()=>{
  let repo;const aries=CM_EDITIONS.find(x=>x.number===24);
  beforeAll(async()=>{repo=new GameRepository();await repo.init();});
  const accel=(uma,deckCards=[],ownedCards=[],ownedParents=[])=>personalizedCmEssentialGroups(aries,'PaceChaser',{repo,uma,deckCards,ownedCards,ownedParents}).find(g=>g.id==='accel');
  it('excludes Beast Mode for both Super Creek variants; My True Strength only when obtainable',()=>{
    for(const id of ['uma_104501','uma_104502']){
      const uma=repo.getUma(id);
      expect(cmEssentialSources(lookupSkillMeta('202481'),{repo,uma}).status).toBe('otherUma');
      const noBrian=accel(uma,[{cardId:'card_30101'}]);
      expect(noBrian.options.map(o=>o.meta.id)).toContain('201902');
      expect(noBrian.options.map(o=>o.meta.id)).not.toContain('202482');
      expect(noBrian.changes.map(o=>o.meta.id)).toContain('202482');
      expect([...noBrian.options,...noBrian.changes].map(o=>o.meta.id)).not.toContain('202481');
      const brian=accel(uma,[{cardId:'card_30123'}]);
      expect(brian.options.map(o=>o.meta.id)).toEqual(['202482']);
      expect(brian.options[0].source.sources.join(' ')).toContain('Glad Tidings');
      expect(brian.options[0].source.sources.join(' ')).not.toContain('Beast Mode');
      const preset=createCmRacePreset({repo,edition:aries,style:'PaceChaser',uma,build:{cards:[{cardId:'card_30101'}]}});
      expect(preset.skillIds).not.toContain('202481');
      expect(preset.skillIds).not.toContain('202482');
      expect(preset.skillIds).toContain('201902');
    }
  });
  it('does not recommend Gold and white as two essential skills of the same family',()=>{
    const uma=repo.getAllUmas().find(u=>u.title==='Ravenous Wolf');
    const groups=personalizedCmEssentialGroups(aries,'PaceChaser',{repo,uma});
    const g=groups.find(g=>g.id==='accel');
    expect(g.options.map(o=>o.meta.id)).toEqual(['202481']);
    expect(groups.every(g=>new Set(g.options.map(o=>o.meta.groupId)).size===g.options.length)).toBe(true);
  });
  it('allows My True Strength through a saved White Spark without allowing the Gold',()=>{
    const uma=repo.getUma('uma_104501');
    const parent={id:'spark',umaId:'uma_101602',source:'owned',blueStat:'Stamina',blueStars:3,pinkAptitude:'Long',pinkStars:3,uniqueStars:3,whiteSparks:[{name:'My True Strength',stars:3}]};
    const route=accel(uma,[],[],[parent]);
    expect(route.options.map(o=>o.meta.id)).toEqual(['202482']);
    expect(route.options[0].source.status).toBe('saved');
  });
  it('never promotes unavailable other-Uma or unknown skills across every CM style',()=>{
    for(const uma of [repo.getUma('uma_104501'),repo.getUma('uma_105701'),repo.getUma('uma_106401')]){
      for(const [style] of CM_STYLES){
        const groups=personalizedCmEssentialGroups(aries,style,{repo,uma});
        expect(groups.every(g=>g.options.every(o=>cmSkillAvailable(o.source)))).toBe(true);
        expect(groups.every(g=>g.changes.every(o=>['owned','missing'].includes(o.source.status)))).toBe(true);
      }
    }
  });
  it('highlights the actual Kyoto priority inheritance by strategy, excluding same-character variants',()=>{
    const creek=repo.getUma('uma_104501');
    const targets={FrontRunner:'900681',Runaway:'900681',PaceChaser:'900061',LateBloomer:'910151',EndRunner:'900231'};
    for(const [style,id] of Object.entries(targets)){
      const p=rankCmInheritedSkills({repo,edition:aries,style,uma:creek});
      expect(p[0]?.id,style).toBe(id);
      expect(p.every(x=>x.uma.name!==creek.name)).toBe(true);
      if(['FrontRunner','Runaway'].includes(style))expect(p[0].delay).toBe(0);
    }
    const kitasan=repo.getUma('uma_106801');
    expect(rankCmInheritedSkills({repo,edition:aries,style:'FrontRunner',uma:kitasan})[0].id).toBe('910201');
    const biwa=repo.getUma('uma_102301');
    expect(rankCmInheritedSkills({repo,edition:aries,style:'EndRunner',uma:biwa})[0].id).not.toBe('900231');
  });
  it('carries the priority inheritance to the recommended test preset',()=>{
    const uma=repo.getUma('uma_104501');
    const build=calculateDynamicCmBuild({repo,edition:aries,style:'PaceChaser',scenarioId:'scenario_grandmasters',uma,reference:true});
    const preset=createCmRacePreset({repo,edition:aries,style:'PaceChaser',uma,build});
    expect(preset.skillIds).toContain(build.parents[0].id);
    expect(preset.skillIds).not.toContain('202481');
    expect(preset.skillIds.filter(id=>/^9\d{5}$/.test(id)).length).toBeLessThanOrEqual(1);
  });
});
