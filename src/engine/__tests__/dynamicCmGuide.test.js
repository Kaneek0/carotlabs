import { beforeAll,describe,expect,it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { CM_EDITIONS,CM_STYLES } from '../../data/championsMeetingEditions';
import { rankDynamicCmUmas, cmCourseFacts, cmSkillCompatible, calculateDynamicCmBuild } from '../dynamicCmGuide';
import { lookupSkillMeta } from '../SkillRecommender';
import { getCardCharacterKeys,getUmaCharacterKey } from '../cardScoring';

describe('Dynamic Champions Meeting guide',()=>{
  let repo;
  const aries=CM_EDITIONS.find(e=>e.number===24);
  beforeAll(async()=>{repo=new GameRepository();await repo.init();});
  it('uses Kyoto exact conditions and late-race geometry',()=>{
    const facts=cmCourseFacts(aries,'EndRunner');
    expect(facts.lateStart).toBe(2133);
    expect(facts.segment).toBe('Reta');
    for(const name of ['Kyoto Racecourse ○','Right-Handed ○','Spring Runner ○','Firm Conditions ○','Sunny Days ○','Straightaway Spurt'])
      expect(cmSkillCompatible(lookupSkillMeta(name),aries,'EndRunner',facts),name).toBe(true);
    for(const name of ['Tokyo Racecourse ○','Left-Handed ○','Winter Runner ○','Wet Conditions ○','Mile Corners ○','Pace Chaser Corners ○'])
      expect(cmSkillCompatible(lookupSkillMeta(name),aries,'EndRunner',facts),name).toBe(false);
  });
  it('ranks only released compatible variants, includes owned options and supports every distance',()=>{
    const umas=repo.getAllUmas();
    const ownedUmas=umas.map(u=>({umaId:u.id,potentialLevel:5,starUnlock:3}));
    for(const edition of [aries,...CM_EDITIONS.filter(e=>[25,26,27,29].includes(e.number))]){
      for(const [style] of CM_STYLES){
        const r=rankDynamicCmUmas({edition,style,umas,ownedUmas});
        expect(r.all.every(p=>p.grades.every(g=>['A','B','S'].includes(g)))).toBe(true);
        expect(r.global.every(p=>p.owned)).toBe(true);
        if(style!=='Runaway') expect(r.all.length).toBeGreaterThan(0);
      }
    }
    const run=rankDynamicCmUmas({edition:aries,style:'Runaway',umas,ownedUmas});
    expect(run.all.map(p=>p.uma.name)).toContain('Mejiro Palmer');
    expect(run.all.map(p=>p.uma.name)).not.toContain('Kitasan Black');
  });
  it('calculates a legal full reference and legal inventory build, with no incompatible skills',()=>{
    const umas=repo.getAllUmas();
    const uma=rankDynamicCmUmas({edition:aries,style:'EndRunner',umas}).global[0].uma;
    const ownedCards=repo.getAllSupportCards().slice(0,40).map(c=>({cardId:c.id,uncapLevel:2}));
    const args={repo,edition:aries,style:'EndRunner',scenarioId:'scenario_grandmasters',uma,ownedCards};
    for(const reference of [true,false]){
      const result=calculateDynamicCmBuild({...args,reference});
      expect(result.cards.length).toBe(6);
      expect(new Set(result.cards.map(c=>c.cardId)).size).toBe(6);
      expect(result.cards.filter(c=>c.isRental).length).toBeLessThanOrEqual(1);
      const charKeys=result.cards.flatMap(c=>getCardCharacterKeys(c.master));
      expect(new Set(charKeys).size).toBe(charKeys.length);
      expect(charKeys).not.toContain(getUmaCharacterKey(uma));
      expect(result.skills.length).toBeGreaterThan(0);
      expect(result.skills.every(s=>cmSkillCompatible(lookupSkillMeta(s.skillName),aries,'EndRunner'))).toBe(true);
      expect(result.parents.every(p=>p.uma.name!==uma.name)).toBe(true);
      expect(result.context.targetStamina).toBeGreaterThan(1100);
      if(!reference) expect(result.cards.filter(c=>!c.isRental).every(c=>ownedCards.some(o=>o.cardId===c.cardId && o.uncapLevel===c.uncapLevel))).toBe(true);
    }
  },30000);
  it('keeps registered 0-star Unique separate from actual inherited recommendations',()=>{
    const uma=repo.getUma('uma_105701');
    const saved={id:'zero',umaId:'uma_100701',source:'owned',blueStat:'Stamina',blueStars:3,pinkAptitude:'Long',pinkStars:3,uniqueStars:0,whiteSparks:[{name:'Long Corners ○',stars:3}]};
    const result=calculateDynamicCmBuild({repo,edition:aries,style:'EndRunner',scenarioId:'scenario_grandmasters',uma,ownedParents:[saved],reference:true});
    expect(result.savedParents.find(p=>p.id==='zero')).toMatchObject({uniqueStars:0,uniqueFit:false,whites:1});
    expect(result.parents.filter(p=>p.uma.id===saved.umaId).every(p=>!p.saved)).toBe(true);
  },30000);
  it('does not manufacture owned cards for empty inventory',()=>{
    const uma=rankDynamicCmUmas({edition:aries,style:'PaceChaser',umas:repo.getAllUmas()}).global[0].uma;
    const result=calculateDynamicCmBuild({repo,edition:aries,style:'PaceChaser',scenarioId:'scenario_grandmasters',uma,ownedCards:[]});
    expect(result.cards.length).toBeLessThanOrEqual(1);
  },30000);
});
