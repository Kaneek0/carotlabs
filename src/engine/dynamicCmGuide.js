import { RecommendationEngine } from './RecommendationEngine';
import { computeTargetStatsForBuild } from './deckBuilder';
import { lookupSkillMeta, recommendSkillsForBuild, computeBlueSparkPlan, computePinkSparkPlan, computeWhiteSparkPlan } from './SkillRecommender';
import { findUmalatorCourse, getUmalatorUnique } from './umalatorRace';
import { buildCourseProfile, inspectCourse } from './courseMapProfile';
import { getUmaMoePairAffinity, getUmaMoeBaseId, computeParentLineageSummary, normalizeUniqueSparkStars } from './UmaMoeParentHelper';
import { describeDeckSynergy } from './synergyPresentation';

const grades = { S: 5, A: 4, B: 3 };
const normStyle = style => style === 'Runaway' ? 'FrontRunner' : style;
const maps = {
  rotation: { Right: 1, Left: 2 }, season: { Spring: 1, Summer: 2, Fall: 3, Winter: 4 },
  weather: { Sunny: 1, Cloudy: 2, Rainy: 3, Snowy: 4 }, ground_condition: { Firm: 1, Good: 2, Soft: 3, Heavy: 4 },
  distance_type: { Sprint: 1, Mile: 2, Medium: 3, Long: 4 },
  running_style: { FrontRunner: 1, PaceChaser: 2, LateBloomer: 3, EndRunner: 4 },
  ground_type: { Turf: 1, Dirt: 2 },
};
const cmp = { '==': (a,b)=>a===b, '!=': (a,b)=>a!==b, '>=':(a,b)=>a>=b, '<=':(a,b)=>a<=b, '>':(a,b)=>a>b, '<':(a,b)=>a<b };
// These variants have a documented Career route to Runaway. Do not infer the skill from Front Runner A.
const runawayIds = new Set(['uma_100201','uma_106401','uma_106501','uma_106601']);
export const cmRunawayEligible=uma=>runawayIds.has(uma?.id);
const matchStyle = (meta, edition, style) =>
  (!meta?.distances?.length || meta.distances.includes(edition.distance)) &&
  (!meta?.styles?.length || meta.styles.includes(normStyle(style))) &&
  (!meta?.surface || (Array.isArray(meta.surface) ? meta.surface.includes(edition.surface) : meta.surface === edition.surface));

export function cmCourseFacts(edition, style) {
  const course = findUmalatorCourse(edition)?.course;
  const lateStart = Math.round(edition.meters * 2 / 3);
  const model = course ? buildCourseProfile(course) : null;
  const segment = model ? inspectCourse(model,lateStart).segment : null;
  const values = {
    track_id: course?.raceTrackId, rotation: maps.rotation[edition.turn], season: maps.season[edition.season],
    weather: maps.weather[edition.weather], ground_condition: maps.ground_condition[edition.condition],
    distance_type: maps.distance_type[edition.distance], running_style: maps.running_style[normStyle(style)],
    ground_type: maps.ground_type[edition.surface], course_distance: edition.meters,
  };
  return { course, model, lateStart, segment, values };
}

// Reject only if every OR branch has a known impossible static condition.
// Unknown positional, random and race-state conditions remain conditional.
export function cmSkillCompatible(meta, edition, style, facts = cmCourseFacts(edition,style)) {
  if (!meta || !matchStyle(meta,edition,style)) return false;
  const raw = meta.condition?.raw || '';
  return raw.split('@').some(branch => branch.split('&').every(token => {
    const m = token.trim().match(/^([a-z_]+)(==|!=|>=|<=|>|<)(\d+)$/);
    if (!m || facts.values[m[1]] == null) return true;
    return cmp[m[2]](facts.values[m[1]], Number(m[3]));
  }));
}

export function cmAccelerationWindow(meta, edition, facts) {
  if (!meta?.effects?.some(e=>e.type===31) || !facts.model) return null;
  const { phase, trackShape, raw = '' } = meta.condition || {};
  if(['900681','910201','100681','110201'].includes(meta.id)){
    const when=facts.course?.straights?.find(s=>s.frontType===2&&s.end>facts.lateStart);
    return when?Math.max(0,when.start-facts.lateStart):null;
  }
  if (phase !== 'late' && !/is_lastspurt==1|phase>=2|phase==2/.test(raw)) return null;
  // A shape alone describes when it can first be possible, never a guaranteed activation.
  if (/remain_distance|distance_rate|random|is_finalcorner|is_finalstraight|finalcorner|finalstraight/.test(raw)) return null;
  const segments = trackShape === 'corner' ? facts.model.corners : trackShape === 'straight' ? facts.model.straights : null;
  if (!segments) return null;
  const first = segments.find(s=>s.to>facts.lateStart);
  return first ? Math.max(facts.lateStart, first.from) - facts.lateStart : null;
}
const uniqueMeta = uma => {
  const unique = getUmalatorUnique(uma, Math.max(3,uma.baseRarity || 3));
  return lookupSkillMeta(unique?.id) || lookupSkillMeta(uma.uniqueSkillName);
};
const approved = u => u && (u.server === 'global' || !u.server);
const compatibleName = (name, edition, style, facts) => {
  const meta = lookupSkillMeta(name);
  // Unclassified names are not marketed as course-compatible.
  return Boolean(meta && cmSkillCompatible(meta,edition,style,facts));
};
export function cmMainAccelerationRoute(edition,style,facts=cmCourseFacts(edition,style)) {
  const section=facts.model?.straights?.find(s=>s.from<=facts.lateStart&&s.to>facts.lateStart);
  const backStraight=Boolean(section&&facts.course?.straights?.find(s=>s.start<=facts.lateStart&&s.end>facts.lateStart)?.frontType===2);
  const corner=facts.model?.corners?.find(s=>s.to>facts.lateStart);
  const earlyCorner=Boolean(corner&&Math.max(0,corner.from-facts.lateStart)<=35);
  if(['FrontRunner','Runaway'].includes(style)) return backStraight?['900681','910201']:earlyCorner?['900201']:['200491','200492'];
  if(style==='PaceChaser') return edition.distance==='Long'?['202481','202482']:edition.distance==='Medium'?['202431','202432','201901','201902']:['201901','201902'];
  if(style==='LateBloomer') return edition.distance==='Long'?['202421','202422']:earlyCorner?['900591','900271','200601','200602']:['200601','200602','200491','200492'];
  return section?['200641','200642']:earlyCorner?['900271','900591','200491','200492']:['200491','200492'];
}
export function rankDynamicCmUmas({edition,style,umas,ownedUmas=[]}) {
  const facts = cmCourseFacts(edition,style), owned = new Map(ownedUmas.map(x=>[x.umaId,x]));
  const mainIds=cmMainAccelerationRoute(edition,style,facts);
  const all = umas.filter(approved).flatMap(uma => {
    if (style === 'Runaway' && !runawayIds.has(uma.id)) return [];
    const ranks = [uma.surfaceAptitude?.[edition.surface],uma.distanceAptitude?.[edition.distance],uma.styleAptitude?.[normStyle(style)]];
    if (!ranks.every(r=>grades[r])) return [];
    const instance = owned.get(uma.id);
    const native = [...(uma.innateSkills || []),...(uma.awakeningSkills || []).filter(s=>!instance || s.potentialLevel<=instance.potentialLevel).map(s=>s.skillName)]
      .map(lookupSkillMeta).filter(m=>cmSkillCompatible(m,edition,style,facts));
    const uniq = uniqueMeta(uma);
    const applicableUnique = cmSkillCompatible(uniq,edition,style,facts);
    const delay = applicableUnique ? cmAccelerationWindow(uniq,edition,facts) : null;
    const recovery = native.some(m=>m.effects?.some(e=>e.type===9)) || (applicableUnique && uniq.effects?.some(e=>e.type===9));
    const staminaGrowth = uma.statGains?.Stamina || 0;
    const routeMeta=[...native, ...(applicableUnique?[uniq]:[])].find(m=>mainIds.includes(m.id)||mainIds.includes('9'+m.id.slice(1)));
    const routeGold=routeMeta?.rarity==='gold'||routeMeta?.rarity==='unique';
    const lockedRoute=!routeMeta && uma.awakeningSkills?.find(s=>mainIds.includes(lookupSkillMeta(s.skillName)?.id));
    const score = ranks.reduce((s,r)=>s+grades[r]*22,0) + Math.min(native.length,7)*2
      + (applicableUnique ? 5 : 0) + (delay===0 ? 14 : delay!=null && delay<=100 ? 7 : 0)
      + (edition.distance==='Long' ? (recovery ? 12 : 0)+staminaGrowth*.35 : 0)
      + (uma.statGains?.Speed || 0)*.18 + (routeGold?30:routeMeta?10:lockedRoute?14:0);
    const gaps = ranks.map((r,i)=>r==='B' ? [edition.surface,edition.distance,normStyle(style)][i] : null).filter(Boolean);
    const reason = [gaps.length ? 'Aptidão B: corrigir '+gaps.join(', ')+' para A.' : 'Aptidões A/S no perfil.',
      applicableUnique ? 'Unique: '+uniq.name+' (ativação condicional).' : null,
      delay===0 ? 'A janela de aceleração pode começar no início de late-race.' : null,
      edition.distance==='Long' && recovery ? 'Kit com Recovery.' : null,
      routeMeta ? 'Rota de aceleração própria: '+routeMeta.name+'.' : lockedRoute ? 'Rota principal mediante Awakening Lv. '+lockedRoute.potentialLevel+'.' : null,
      style==='Runaway' ? 'Requer desbloqueio de Runaway na Career.' : null].filter(Boolean).join(' ');
    return [{uma,grades:ranks,owned:Boolean(instance),reason,score}];
  }).sort((a,b)=>b.score-a.score || a.uma.id.localeCompare(b.uma.id));
  return {global:all.slice(0,8),inventory:all.filter(x=>x.owned).slice(0,8),all};
}

export function dynamicCmContext(repo,edition,style,scenarioId) {
  const scenario=repo.getScenario(scenarioId);
  const target=computeTargetStatsForBuild({scenario,distance:edition.distance,style:normStyle(style),goalMode:'champions_meeting'});
  // Distance within Long is material. Kyoto 3200 needs a larger margin than 2500.
  if (edition.distance==='Long') {
    target.Stamina=Math.min(scenario?.statCap?.Stamina || 2000,Math.max(target.Stamina,Math.round((1000+(edition.meters-2500)*.23+(style==='Runaway'?180:0))/10)*10));
  } else if (style==='Runaway') target.Stamina=Math.min(scenario?.statCap?.Stamina || 2000,target.Stamina+150);
  return {scenario,scenarioId,style:normStyle(style),distance:edition.distance,surface:edition.surface,goalMode:'champions_meeting',target,targetStamina:target.Stamina};
}

function courseRepository(repo,edition,style,facts) {
  const cards=repo.getAllSupportCards().filter(approved).map(c=>({...c,
    hints:(c.hints||[]).filter(n=>{const m=lookupSkillMeta(n);return m?.rarity==='white'&&!m.isEvolved&&compatibleName(n,edition,style,facts);}),
    ...(c.goldSkillInfo?{goldSkillInfo:{...c.goldSkillInfo,goldSkills:(c.goldSkillInfo.goldSkills||[]).filter(n=>compatibleName(n,edition,style,facts))}}:{})
  }));
  const byId=new Map(cards.map(c=>[c.id,c]));
  // Explicitly scoped read-only view; no mutation of synchronized catalog.
  return Object.assign(Object.create(repo),{
    getAllSupportCards:()=>cards,getSupportCard:id=>byId.get(id),
  });
}

// Aries 3200 m pre-event guide, separated from observed player usage.
// The exact course matters: do not transfer these priorities to a different edition.
const KYOTO_3200_INHERITANCE={
  FrontRunner:['900681','910201'],
  Runaway:['900681','910201'],
  PaceChaser:['900061','900031','900161','900681','910201','900451'],
  LateBloomer:['910151','900231','900171','910031','910111','900061'],
  EndRunner:['900231','910151','900171','910031','910111','900061'],
};
const INHERITED_NOTES={
  '900681':'Aceleração na reta de trás em 1º–2º, próxima do início de late-race.',
  '910201':'Alternativa de aceleração na reta de trás em 1º–2º.',
  '900061':'Velocidade com 200 m restantes, entre 2º e 5º e na metade dianteira.',
  '900031':'Velocidade na reta final, com condição de aproximação.',
  '900161':'Velocidade a partir da última curva; requer ultrapassagem por fora.',
  '900231':'Velocidade na curva final se estiver entre as quatro primeiras; condição de Rushed afeta a força.',
  '910151':'Velocidade perto dos 400 m finais; posição dianteira e ativações anteriores importam.',
  '900171':'Velocidade na reta final após ultrapassagens qualificadas na fase final.',
  '910031':'Velocidade na reta final após seguir uma adversária próxima.',
  '910111':'Recovery no meio da corrida se cumprir a condição de perda de posição.',
  '900451':'Recovery no meio e na faixa dianteira, sem estar em 1º.',
};
export function rankCmInheritedSkills({repo,edition,style,uma,ownedUmas=[],ownedParents=[],limit=6}){
  const facts=cmCourseFacts(edition,style),main=cmMainAccelerationRoute(edition,style,facts);
  const isKyoto=edition.number===24&&edition.track==='Kyoto'&&edition.meters===3200&&edition.surface==='Turf';
  const editorial=isKyoto?KYOTO_3200_INHERITANCE[style]||[]:[];
  const targetBase=getUmaMoeBaseId(uma);
  const front=['FrontRunner','Runaway'].includes(style);
  const back=['EndRunner','LateBloomer'].includes(style);
  const candidates=repo.getAllUmas().filter(approved).flatMap(p=>{
    if(p.name===uma?.name || (targetBase&&targetBase===getUmaMoeBaseId(p)))return [];
    const unique=getUmalatorUnique(p,3);
    const inherited=unique&&lookupSkillMeta('9'+unique.id.slice(1));
    if(!cmSkillCompatible(inherited,edition,style,facts))return [];
    const raw=inherited.condition?.raw||'',branches=raw.split('@');
    // Only exclude positional incompatibility if every OR branch is clearly implausible.
    if(front&&branches.every(b=>/order_rate>50|order>=6/.test(b)))return [];
    if(back&&branches.every(b=>/order==1(?:&|$)|order<=2(?:&|$)/.test(b)))return [];
    const delay=cmAccelerationWindow(inherited,edition,facts);
    const recovery=inherited.effects?.some(e=>e.type===9&&e.value>0);
    const acceleration=inherited.effects?.some(e=>e.type===31&&e.value>0);
    const velocity=inherited.effects?.some(e=>e.type===27&&e.value>0);
    if(!acceleration&&!velocity&&!(edition.distance==='Long'&&recovery))return [];
    const idx=editorial.indexOf(inherited.id);
    // On Kyoto 3200, late-corner acceleration is not a replacement for straight acceleration.
    if(isKyoto&&acceleration&&idx<0&&(!velocity||delay==null||delay>100))return [];
    const early=main.includes(inherited.id)&&acceleration||acceleration&&delay!=null&&delay<=100;
    const affinity=getUmaMoePairAffinity(uma,p)||0;
    const saved=ownedParents.some(o=>o.umaId===p.id&&o.source!=='friend'&&normalizeUniqueSparkStars(o.uniqueStars,0)>0);
    const savedFriend=ownedParents.some(o=>o.umaId===p.id&&o.source==='friend'&&normalizeUniqueSparkStars(o.uniqueStars,0)>0);
    const own=ownedUmas.some(o=>o.umaId===p.id);
    const role=early?'Aceleração':recovery&&!velocity?'Recovery':velocity?'Velocidade':'Aceleração condicional';
    const score=idx>=0?1000-idx*100+Math.min(affinity,50)*.1:
       (early?100:velocity?45:recovery&&edition.distance==='Long'?35:10)+Math.min(affinity,50)*.3+(saved?4:0);
    const note=isKyoto&&INHERITED_NOTES[inherited.id]?INHERITED_NOTES[inherited.id]:
      early?(delay===0?'Janela possível desde o início de late-race; depende de posição/condições.':'Janela de aceleração próxima à transição; teste a condição.'):
      velocity?'Complemento de velocidade; não substitui a aceleração precoce. Confira o gatilho de posição.':
      recovery?'Reserva de fôlego condicional; confirme a necessidade em teste.':'Não há janela precoce confirmada; use como opção situacional.';
    return [{uma:p,id:inherited.id,skill:inherited.name,delay,affinity,saved,savedFriend,own,score,role,note,
      priority:idx>=0||early?'high':'conditional',editorial:idx>=0}];
  }).sort((a,b)=>b.score-a.score||a.uma.id.localeCompare(b.uma.id));
  const seen=new Set();
  return candidates.filter(p=>{if(seen.has(p.uma.name))return false;seen.add(p.uma.name);return true;}).slice(0,limit);
}
export function calculateDynamicCmBuild({repo,edition,style,scenarioId,uma,ownedUmas=[],ownedCards=[],ownedParents=[],reference=false}) {
  const facts=cmCourseFacts(edition,style),context=dynamicCmContext(repo,edition,style,scenarioId);
  const scoped=courseRepository(repo,edition,style,facts);
  const engine=new RecommendationEngine(scoped);
  const instance=ownedUmas.find(u=>u.umaId===uma.id) || {umaId:uma.id,starUnlock:Math.max(3,uma.baseRarity||3),potentialLevel:5};
  const inv={ownedUmas:[instance],ownedCards,ownedParents};
  const args=[uma.id,scenarioId,edition.distance,context.style,edition.surface,'champions_meeting'];
  const options={targetStamina:context.targetStamina,skipParents:true,skipAlternatives:true};
  const result=reference ? engine.generateMetaReferenceDeck(...args,ownedCards,options) : engine.generateBestDeck(inv,...args,options);
  const cards=((reference ? result?.cards : result?.recommendedDeck) || []).map(c=>({...c,master:scoped.getSupportCard(c.cardId)})).filter(c=>c.master);
  const fit=describeDeckSynergy({cards},{...context,repo:scoped,uma,umaInstance:instance});
  const {prioritySkills}=recommendSkillsForBuild({...context,uma,umaInstance:instance,deckCards:cards,includeAllCandidates:true});
  const skills=prioritySkills.filter(s=>s.role!=='Tática / Debuff' && compatibleName(s.skillName,edition,style,facts))
    .map(s=>({...s,delay:cmAccelerationWindow(lookupSkillMeta(s.skillName),edition,facts)}))
    .sort((a,b)=>(b.fitScore+(b.delay===0?20:0))-(a.fitScore+(a.delay===0?20:0)));
  const blue=computeBlueSparkPlan({uma,distance:edition.distance,style:context.style,recommendedDeck:cards,cardById:new Map(cards.map(c=>[c.cardId,c.master]))});
  const pink=computePinkSparkPlan({uma,surface:edition.surface,distance:edition.distance,style:context.style});
  const white=computeWhiteSparkPlan({...context,prioritySkills:skills});
  const targetBase=getUmaMoeBaseId(uma);
  const candidates=rankCmInheritedSkills({repo,edition,style,uma,ownedUmas,ownedParents,limit:Infinity});
  const parents=candidates.slice(0,6);
  const savedParents=ownedParents.flatMap(p=>{
    const master=repo.getUma(p.umaId);
    if(!approved(master)||master.name===uma.name||(targetBase&&targetBase===getUmaMoeBaseId(master))) return [];
    const lineage=computeParentLineageSummary(p);
    const pinkCount=(lineage.pinkBreakdown?.[edition.distance]||0)+(lineage.pinkBreakdown?.[context.style]||0)+(lineage.pinkBreakdown?.[edition.surface]||0);
    const blueCount=(lineage.blueBreakdown?.[blue.factorLabel]||0)+(lineage.blueBreakdown?.[blue.secondaryFactorLabel]||0);
    const whites=(lineage.combinedWhiteSparks||[]).filter(w=>compatibleName(w.name,edition,style,facts));
    const uniqueStars=normalizeUniqueSparkStars(p.uniqueStars,0);
    const uniqueFit=uniqueStars>0 && candidates.some(c=>c.uma.id===master.id);
    if(!pinkCount&&!blueCount&&!whites.length&&!uniqueFit) return [];
    return [{id:p.id,uma:master,source:p.source,blue:lineage.blueSummaryLabel,pink:lineage.pinkSummaryLabel,uniqueStars,uniqueFit,whites:whites.length,score:pinkCount*3+blueCount*2+Math.min(whites.length,12)+(uniqueFit?10:0)}];
  }).sort((a,b)=>b.score-a.score).slice(0,4);
  return {context,cards,fit,skills:skills.slice(0,16),blue,pink,white:{...white,skills:white.skills.filter(s=>compatibleName(s.name,edition,style,facts))},parents,savedParents,ratio:result?.ratioSummary,reference};
}
