import { describe, it, expect } from 'vitest';
import { parentTargetStats, parentDeckArchetypes, PARENT_STATS, resolveParentGoal, parentSkillKey, parentSparkChance, buildParentSkillCatalog, selectedParentCardMatches, parentCoverageCount, rankParentSkillRecommendations, rankParentInheritanceOptions } from '../parentTraining';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import { buildSimulatorSkillPlan } from '../skills/purchasePlan';

describe('Objetivo Parents', () => {
  it('foca o atributo e respeita os limites do cenário', () => {
    for (const stat of PARENT_STATS) {
      const targets = parentTargetStats({}, 'Mile', stat);
      expect(targets[stat]).toBe(1101);
      expect(Object.values(targets).every(value => value >= 600)).toBe(true);
      expect(parentTargetStats({statCap: {[stat]: 1000}}, 'Mile', stat)[stat]).toBe(1000);
    }
  });
  it('mantém seis slots, duas cartas do atributo escolhido e o vínculo do cenário', () => {
    for (const stat of PARENT_STATS) {
      for (const link of [null, 'Group', 'Friend']) {
        for (const distance of ['Sprint', 'Mile', 'Medium', 'Long']) {
          for (const plan of Object.values(parentDeckArchetypes(stat, link, distance))) {
            expect(Object.values(plan.ratio).reduce((a,b)=>a+b, 0)).toBe(6);
            expect(plan.ratio[stat]).toBeGreaterThanOrEqual(2);
            if(link) expect(plan.ratio[link]).toBe(1);
          }
        }
      }
    }
  });
  it('prioriza aprendíveis, não Unique automática nem Awakening bloqueado', () => {
    const base = {role: 'Velocidade', fitScore: 80, partialDistance: false };
    const plan = buildSimulatorSkillPlan([
      {...base, skillName: 'Straightaway Adept', acquisition:'hint'},
      {...base, skillName: 'Professor of Curvature', acquisition:'event',isGold:true},
      {...base, skillName:'Locked', acquisition:'locked',fitScore:200},
      {...base, skillName:'Unique', acquisition:'unique',fitScore:300},
    ], {goalMode:'parents',distance:'Mile'});
    expect(plan.priorities[0].skillName).toBe('Professor of Curvature');
    expect(plan.priorities.map(s=>s.skillName)).not.toContain('Locked');
    expect(plan.priorities.map(s=>s.skillName)).not.toContain('Unique');
  });
  it('gera decks do inventário e referência de Parents com alvo escolhido e empréstimo limitado', async () => {
    localStorage.clear();
    const repo = new GameRepository(); await repo.init();
    const engine = new RecommendationEngine(repo);
    const umaId = 'uma_100101', scenarioId = 'scenario_grandmasters';
    const ownedCards = repo.getAllSupportCards().map(c=>({cardId:c.id,uncapLevel:4}));
    const inv = {ownedUmas:[{umaId, starUnlock:3,potentialLevel:5}],ownedCards};
    for(const stat of ['Power','Stamina']) {
      const options={parentFocusStat:stat,skipAlternatives:true,skipParents:true,preferCurated:true};
      const bundle=engine.generateBestDecks(inv,umaId,scenarioId,'Medium','PaceChaser','Turf','parents',options);
      expect(bundle.primaryDeck.targetStats[stat]).toBe(1101);
      expect(bundle.primaryDeck.recommendedDeck).toHaveLength(6);
      expect(bundle.primaryDeck.recommendedDeck.filter(c=>c.isRental)).toHaveLength(1);
      const ref=engine.generateMetaReferenceDeck(umaId,scenarioId,'Medium','PaceChaser','Turf','parents',ownedCards,options);
      expect(ref.cards).toHaveLength(6);
      expect(ref.cards.filter(c=>c.master.cardType===stat).length).toBeGreaterThanOrEqual(2);
    }
  }, 30000);
  it('separa as aptidões da Career do objetivo de herança', () => {
    const goal = resolveParentGoal({goalMode:'parents',distance:'Sprint',style:'PaceChaser',surface:'Turf',
      parentDistance:'Long',parentStyle:'FrontRunner',parentSurface:'Dirt',parentSkillGoals:['x','x','y']});
    expect(goal).toEqual({distance:'Long',style:'FrontRunner',surface:'Dirt',skills:['x','y']});
    expect(resolveParentGoal({goalMode:'career'})).toBeNull();
  });

  it('agrupa Gold e White em uma família, mantém a chance condicional e prioriza cobertura no deck', async () => {
    localStorage.clear();
    const repo = new GameRepository(); await repo.init();
    const engine=new RecommendationEngine(repo);
    const umaId='uma_100101', uma=repo.getUma(umaId), scenarioId='scenario_grandmasters';
    const key=parentSkillKey('Corner Recovery ○');
    expect(key).toBeTruthy();
    expect(parentSkillKey('Swinging Maestro')).toBe(key);
    expect(parentSparkChance('Swinging Maestro')).toBe(40);
    expect(parentSparkChance('Corner Recovery ○')).toBe(20);
    const goal={distance:'Long',style:'FrontRunner',surface:'Turf',skills:[key,parentSkillKey('Groundwork')]};
    const catalog=buildParentSkillCatalog(repo.getAllSupportCards(),uma,{potentialLevel:5},goal);
    expect(catalog.filter(x=>x.key===key)).toHaveLength(1);
    expect(catalog.find(x=>x.key===key).sources.some(s=>s.name==='Swinging Maestro')).toBe(true);
    const master=repo.getAllSupportCards().find(c=>selectedParentCardMatches(c,goal).some(s=>s.key===key));
    const ctx={distance:'Medium',style:'PaceChaser',surface:'Turf',uma,goalMode:'parents',scenarioId};
    const base=engine.scoreCardForBuild({cardId:master.id,uncapLevel:4},master,ctx);
    const targeted=engine.scoreCardForBuild({cardId:master.id,uncapLevel:4},master,{...ctx,parentGoal:{...goal,distance:'Medium',style:'PaceChaser'}});
    expect(targeted.synergyScore).toBeGreaterThan(base.synergyScore);
    const ownedCards=repo.getAllSupportCards().map(c=>({cardId:c.id,uncapLevel:4}));
    const inv={ownedUmas:[{umaId,starUnlock:3,potentialLevel:5}],ownedCards};
    const options={parentFocusStat:'Power',parentGoal:goal,skipAlternatives:true,skipParents:true};
    const result=engine.generateBestDecks(inv,umaId,scenarioId,'Medium','PaceChaser','Turf','parents',options);
    expect(result.primaryDeck.targetDistance).toBe('Medium');
    expect(result.primaryDeck.targetStyle).toBe('PaceChaser');
    expect(result.primaryDeck.recommendedDeck).toHaveLength(6);
    expect(result.primaryDeck.recommendedDeck.filter(c=>c.isRental)).toHaveLength(1);
    const items=result.primaryDeck.recommendedDeck.map(c=>({...c,master:repo.getSupportCard(c.cardId)}));
    expect(parentCoverageCount(items,goal)).toBe(2);
    const ref=engine.generateMetaReferenceDeck(umaId,scenarioId,'Medium','PaceChaser','Turf','parents',ownedCards,options);
    expect(parentCoverageCount(ref.cards,goal)).toBe(2);
  },30000);

  it('destaca prioridades de herança distintas para Front Runner e End Closer sem alterar a seleção', async () => {
    localStorage.clear(); const repo=new GameRepository(); await repo.init();
    const uma=repo.getUma('uma_100101'), cards=repo.getAllSupportCards();
    const getTop=style=>{
      const goal={distance:'Long',style,surface:'Turf',skills:[]};
      return rankParentSkillRecommendations(buildParentSkillCatalog(cards,uma,{potentialLevel:5},goal),goal);
    };
    const front=getTop('FrontRunner'), end=getTop('EndRunner');
    expect(front.length).toBe(8);expect(end.length).toBe(8);
    expect(front.some(skill=>skill.name==='Groundwork')).toBe(true);
    expect(end.some(skill=>skill.name==='Uma Stan')).toBe(true);
    expect(front.map(skill=>skill.key)).not.toEqual(end.map(skill=>skill.key));
    expect(front.every(skill=>skill.compatible)).toBe(true);
  });

  it('recomenda apenas perfis elegíveis para Pink Spark e distingue a Uma pela Unique e skills', async () => {
    localStorage.clear(); const repo=new GameRepository(); await repo.init();
    const uma=repo.getUma('uma_100201');
    const goal={distance:'Medium',style:'FrontRunner',surface:'Turf'};
    const styles=rankParentInheritanceOptions(uma,{starUnlock:3,potentialLevel:5},goal,'style');
    expect(styles.find(s=>s.value==='FrontRunner').recommended).toBe(true);
    expect(styles.filter(s=>s.recommended).every(s=>['A','S'].includes(uma.styleAptitude[s.value]))).toBe(true);
    const distances=rankParentInheritanceOptions(uma,{starUnlock:3,potentialLevel:5},goal,'distance');
    expect(distances.some(s=>s.recommended)).toBe(true);
    expect(distances.filter(s=>s.recommended).every(s=>['A','S'].includes(uma.distanceAptitude[s.value]))).toBe(true);
  });

  it('mantém os pares Corners/Straightaways da distância e estratégia no Top 8 quando disponíveis', async () => {
    localStorage.clear(); const repo=new GameRepository(); await repo.init();
    const uma=repo.getUma('uma_100101'), cards=repo.getAllSupportCards();
    for(const distance of ['Sprint','Mile','Medium','Long']) {
      for(const [style,label] of [['FrontRunner','Front Runner'],['PaceChaser','Pace Chaser'],['LateBloomer','Late Surger'],['EndRunner','End Closer']]){
        const goal={distance,style,surface:'Turf',skills:[]};
        const top=rankParentSkillRecommendations(buildParentSkillCatalog(cards,uma,{potentialLevel:5},goal),goal);
        expect(top.some(s=>s.name.startsWith(distance+' Corners')),distance+' '+style).toBe(true);
        expect(top.some(s=>s.name.startsWith(distance+' Straightaways')),distance+' '+style).toBe(true);
        expect(top.some(s=>s.name.startsWith(label+' Corners')),distance+' '+style).toBe(true);
        expect(top.some(s=>s.name.startsWith(label+' Straightaways')),distance+' '+style).toBe(true);
      }
    }
  });
  it('marca as duas superfícies em Agnes Digital e somente Turf em Silence Suzuka', async () => {
    localStorage.clear(); const repo=new GameRepository(); await repo.init();
    const goal={distance:'Mile',style:'PaceChaser',surface:'Turf'};
    const rank=id=>rankParentInheritanceOptions(repo.getUma(id),{starUnlock:3,potentialLevel:5},goal,'surface').filter(o=>o.recommended).map(o=>o.value);
    expect(rank('uma_101901')).toEqual(['Turf','Dirt']);
    expect(rank('uma_100201')).toEqual(['Turf']);
  });

});
