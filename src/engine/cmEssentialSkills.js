import { lookupSkillMeta, getEvolvedSkillsForUma } from './SkillRecommender';
import { getSkillMetaRecords } from './skills/classify';
import { cmCourseFacts, cmSkillCompatible, cmMainAccelerationRoute, cmRunawayEligible } from './dynamicCmGuide';
import { getUmalatorUnique } from './umalatorRace';
import { getUmaCharacterKey, getCardCharacterKeys } from './cardScoring';
import { normalizeUniqueSparkStars, computeParentLineageSummary } from './UmaMoeParentHelper';

const styleLabels={FrontRunner:'Front Runner',Runaway:'Front Runner (Runaway)',PaceChaser:'Pace Chaser',LateBloomer:'Late Surger',EndRunner:'End Closer'};
export function cmAptitudeTargets(edition,style,uma) {
  const actualStyle=style==='Runaway'?'FrontRunner':style;
  return [
    {axis:'Distância',label:edition.distance,rank:uma?.distanceAptitude?.[edition.distance],minimum:'A',target:'S',note:'Prioridade: S aumenta a velocidade máxima; A é o mínimo competitivo.'},
    {axis:'Pista',label:edition.surface,rank:uma?.surfaceAptitude?.[edition.surface],minimum:'A',target:'A',note:'S é bônus de aceleração; corrija aptidão abaixo de A.'},
    {axis:'Estilo',label:styleLabels[style],rank:uma?.styleAptitude?.[actualStyle],minimum:'A',target:'A',note:style==='Runaway'?'Requer Front Runner A e desbloqueio da skill Runaway.':'S é bônus de Wit efetivo; não substitui distância S.'},
  ].map(row=>({...row,correction:row.rank!=null&&!['A','S'].includes(row.rank),met:row.rank==='S'||row.rank===row.target}));
}

const group=(id,label,ids,note,priority='essential')=>({id,label,ids,note,priority});
const byName=name=>lookupSkillMeta(name)?.id;
const normalStyle=style=>style==='Runaway'?'FrontRunner':style;
const hasTrack=meta=>/track_id|rotation|season|weather|ground_condition|course_distance/.test(meta.condition?.raw||'');
const positiveTrackPassive=meta=>meta.role==='Passiva (Verde)' && meta.rarity==='white' && !meta.isEvolved &&
  /○$/.test(meta.name) && meta.effects?.some(e=>[1,2,3,4,5].includes(e.type)&&e.value>0) && hasTrack(meta);
const factsKnown=(meta,facts)=>{
  const keys=(meta.condition?.raw||'').match(/\b(track_id|rotation|season|weather|ground_condition|course_distance)\b/g)||[];
  return keys.length>0 && keys.every(k=>facts.values[k]!=null);
};

export function cmEssentialGroups(edition,style) {
  const facts=cmCourseFacts(edition,style);
  const terrain=facts.model?.corners?.some(s=>s.from<=facts.lateStart&&s.to>facts.lateStart)?'corner':
    facts.model?.straights?.some(s=>s.from<=facts.lateStart&&s.to>facts.lateStart)?'straight':null;
  const earlyStraight=facts.course?.straights?.find(s=>s.end>facts.lateStart);
  const backStraight=terrain==='straight'&&earlyStraight?.frontType===2&&earlyStraight.start<=facts.lateStart;
  const earlyCorner=facts.model?.corners?.find(s=>s.to>facts.lateStart);
  const cornerDelay=earlyCorner?Math.max(0,earlyCorner.from-facts.lateStart):Infinity;
  const primary=[];
  const front=['FrontRunner','Runaway'].includes(style);
  if(style==='Runaway') primary.push(group('runaway','Habilitar a estratégia',['202051'],'Obrigatória para Runaway. É desbloqueada na Career de uma variante elegível; não é uma hint comum.'));
  if(front) {
    primary.push(group('groundwork','Largada: Groundwork',['201601'],'Precisa de três ativações de início de corrida. Planeje passivas compatíveis e outras skills de largada.'));
    primary.push(group('start','Aceleração na largada',['200531','200532'],'Escolha a versão Gold ou branca da mesma família; não são dois efeitos cumulativos.'));
    primary.push(group('launch','Consistência da partida',['200431','200432'],'Reduz o atraso inicial. Gold e branca são alternativas.'));
    const route=cmMainAccelerationRoute(edition,style,facts);
    primary.push(group('accel','Aceleração principal de late-race',route,
      backStraight?'Heranças para 1ª–2ª posição na reta de trás. As duas são alternativas; a posição e o gatilho não são garantidos.':
      cornerDelay<=35?'A herança de Seiun Sky original funciona perto da transição se estiver em 1º.':
      'Sem uma rota de herança precoce confirmada nesta pista: avalie a aceleração condicional e teste o spurt.'))
    primary.push(group('mid','Manter a dianteira',['201271','201272','200541','200542'],'Velocidade e posicionamento de meio de corrida; Top Runner tem condições de disputa.'));
  } else if(style==='PaceChaser') {
    const long=edition.distance==='Long',medium=edition.distance==='Medium';
    primary.push(group('accel','Aceleração principal de late-race',cmMainAccelerationRoute(edition,style,facts),
      long?'Beast Mode/My True Strength: prepare proximidade da líder antes da fase final. My True Strength é a versão branca, não equivale à Gold.':
      medium?'Solid Strike e sua versão branca exigem o perfil Medium e proximidade; Neck and Neck/Head-On são outra rota condicional.':'Neck and Neck ou Head-On dependem de posição na metade dianteira e janela aleatória no late-race.'))
    primary.push(group('mid','Velocidade e posição no meio',['202371','202372'],'Unstoppable ou On the Attack ajudam a entrar na fase final na faixa dianteira.'));
    if(backStraight)primary.push(group('front-inherit','Herança situacional',['900681','910201'],'Somente se entrar no late-race entre as duas primeiras; não substitui o plano principal.','conditional'));
  } else if(style==='LateBloomer') {
    const long=edition.distance==='Long';
    primary.push(group('accel','Aceleração principal de late-race',cmMainAccelerationRoute(edition,style,facts),
      long?'Claw Forward exige last spurt com posição compatível e consome HP. Garanta Recovery e teste a ativação.':
      cornerDelay<=35?'Heranças de curva podem funcionar cedo nesta pista; verifique a faixa de posição. As Gold/white são rotas condicionais alternativas.':
      'Priorize uma aceleração aplicável no começo do late-race; as opções dependem de posição e timing.'))
    primary.push(group('mid','Avançar durante o meio',['200591','200592','201591'],'Velocidade de meio para não iniciar o spurt distante; não confundir com aceleração.'));
  } else {
    const ids=cmMainAccelerationRoute(edition,style,facts);
    primary.push(group('accel','Aceleração principal de late-race',ids,
      terrain==='straight'?'Encroaching Shadow é a rota Gold. Straightaway Spurt é alternativa branca, mais fraca; precisa de last spurt em reta.':
      'Aceleração de curva/posicionamento condicional à entrada da fase final; uma reta tardia pode ser pouco útil.'));
    if(terrain==='straight') primary.push(group('mid','Acompanhar o pelotão',['201591','202921','201611'],'Posicionamento/velocidade antes do spurt. Não dependa de ultrapassagens tardias.'));
    else primary.push(group('mid','Avançar no meio',['201591','201611'],'Velocidade de meio e proximidade com o pelotão; confirme a posição de ativação.'));
  }
  if(facts.model?.slopes?.some(s=>s.grade>0&&s.from<=facts.lateStart&&s.to>facts.lateStart)){
    primary.push(group('hill','Apoio na subida',['201581','201582'],'A subida coincide com a transição, mas o gatilho é aleatório ao longo das subidas. Não substitui a aceleração principal.','conditional'));
  }
  if(!front)primary.push(group('lane','Aceleração / faixa de segurança',['200491','200492'],'Nimble Navigator/No Stopping Me! dependem de outra corredora à frente durante o spurt. Alternativas da mesma família.','conditional'));
  const label=styleLabels[normalStyle(style)];
  const speedIds=[byName(edition.distance+' Corners ○'),byName(edition.distance+' Straightaways ○'),byName(label+' Corners ○'),byName(label+' Straightaways ○')];
  primary.push(group('pace','Velocidade específica da distância e do estilo',speedIds,'Priorize as famílias de curva/reta que encaixam na distância e estratégia. Se a pista não tiver curvas, não compre Corners.','essential'));
  const recovery=['200351','200352',...(edition.distance==='Long'?['200741','200742']:[]),...(style==='PaceChaser'?['201351','201352','200571','200572']:[])];
  primary.push(group('recovery','Fôlego antes do last spurt',recovery,
    edition.meters>=3000?'Em provas de 3000 m ou mais, planeje Recovery Gold suficiente (frequentemente 1–2 com Stamina alta), valide HP e não conte Gold e branca da mesma família em dobro.':
    style==='Runaway'?'Reserve fôlego extra para a disputa de ponta; teste contra outra Runaway.':
    'A quantidade depende de Stamina, distância, debuffs e condições. Não compre Recovery só por ser Gold.',edition.distance==='Long'||style==='Runaway'?'essential':'conditional'));
  const greens=getSkillMetaRecords().filter(m=>positiveTrackPassive(m)&&factsKnown(m,facts)&&cmSkillCompatible(m,edition,style,facts))
    .sort((a,b)=>Math.min(...a.effects.map(e=>e.type))-Math.min(...b.effects.map(e=>e.type))||a.id.localeCompare(b.id)).map(m=>m.id).slice(0,6);
  primary.push(group('greens','Passivas válidas da pista',greens,'Use as condições conhecidas da edição e escolha conforme os atributos que faltam. São especialmente úteis para os gatilhos de largada.','conditional'));
  const shapeAllowed=m=>!(m.condition?.trackShape==='corner'&&facts.model&&!facts.model.corners.length) &&
    !(m.condition?.trackShape==='straight'&&facts.model&&!facts.model.straights.length);
  return primary.map(g=>({...g,options:[...new Set(g.ids.filter(Boolean))].map(id=>lookupSkillMeta(id)).filter(m=>m&&shapeAllowed(m)&&cmSkillCompatible(m,edition,style,facts))}
    )).filter(g=>g.options.length);
}

const isInherited=m=>/^9\d{5}$/.test(m.id);
const nativeId=m=>isInherited(m)?'1'+m.id.slice(1):m.id;
const matches=(name,meta)=>lookupSkillMeta(name)?.id===meta.id || name===meta.name;
const approved=x=>x&&(x.server==='global'||!x.server);
export function cmEssentialSources(meta,{repo,uma,ownedUmas=[],ownedCards=[],ownedParents=[],deckCards=[]}) {
  const instance=ownedUmas.find(x=>x.umaId===uma?.id);
  const targetKey=getUmaCharacterKey(uma);
  const native=getUmalatorUnique(uma||{},Math.max(3,instance?.starUnlock||uma?.baseRarity||3));
  if(meta.id==='202051') return !uma||cmRunawayEligible(uma)?{status:'career',label:'Desbloqueio na Career',sources:[]}:{status:'unavailable',label:'Variante sem rota de Runaway verificada',sources:[]};
  if(isInherited(meta)){
    const candidates=repo.getAllUmas().filter(approved).filter(u=>getUmalatorUnique(u,3)?.id===nativeId(meta));
    if(native?.id===nativeId(meta)) return {status:'native',label:'Unique própria da Uma',sources:[]};
    const usable=candidates.filter(u=>!targetKey||getUmaCharacterKey(u)!==targetKey);
    const saved=usable.filter(u=>ownedParents.some(p=>p.umaId===u.id&&normalizeUniqueSparkStars(p.uniqueStars,0)>0));
        if(!usable.length)return {status:'unavailable',label:'Sem variante Global elegível para herança',sources:[]};
    const own=saved.some(u=>ownedParents.some(p=>p.umaId===u.id&&p.source!=='friend'&&normalizeUniqueSparkStars(p.uniqueStars,0)>0)) || usable.some(u=>ownedUmas.some(o=>o.umaId===u.id));
    return {status:saved.length?'saved':'inherit',label:saved.length?'Parent salvo com Unique':'Buscar por herança',sources:usable.map(u=>u.name+' · '+u.title),borrowed:!own};
  }
  const evolution=getEvolvedSkillsForUma(uma).find(e=>e.baseSkillId===meta.id||e.baseSkillName===meta.name);
  if(uma?.innateSkills?.some(n=>matches(n,meta)))return {status:'native',label:'Hint nativo da Uma',sources:[]};
  const awaken=uma?.awakeningSkills?.find(s=>matches(s.skillName,meta));
  if(awaken||evolution){
    const level=awaken?.potentialLevel||evolution.potentialLevel;
    const locked=instance&&Number(instance.potentialLevel||1)<level;
    return {status:locked?'locked':'native',label:(locked?'Desbloquear ':'')+'Awakening Lv. '+level,sources:evolution?[evolution.name+' (evolução condicional)']:[]};
  }
  const savedWhite=meta.rarity==='white' ? ownedParents.filter(p=>{ const parent=repo.getUma(p.umaId); return parent && (!targetKey||getUmaCharacterKey(parent)!==targetKey) && (computeParentLineageSummary(p).combinedWhiteSparks||[]).some(w=>matches(w.name,meta)); }) : [];
  const cards=repo.getAllSupportCards().filter(approved).filter(c=>!targetKey||!getCardCharacterKeys(c).includes(targetKey)).flatMap(c=>{
    const event=(c.events||[]).some(e=>(e.choices||[]).some(choice=>(choice.goldSkills||[]).some(n=>matches(n,meta))||
      (choice.statsSummary||'').split('·').some(part=>matches(part.trim().replace(/\s+\+\d+$/,''),meta))));
    const gold=meta.rarity==='gold'&&(c.goldSkillInfo?.goldSkills?.some(n=>matches(n,meta))||event);
    const hint=meta.rarity!=='gold'&&c.hints?.some(n=>matches(n,meta));
    const eventWhite=meta.rarity==='white'&&event;
    if(!gold&&!hint&&!eventWhite)return [];
    const deck=deckCards.some(d=>d.cardId===c.id),own=ownedCards.some(d=>d.cardId===c.id);
    return [{c,deck,own,kind:gold?(c.goldSkillInfo?.goldSkillStatus==='guaranteed'?'evento Gold':'evento Gold condicional'):hint?'hint':'evento de suporte'}];
  }).sort((a,b)=>Number(b.deck)-Number(a.deck)||Number(b.own)-Number(a.own)||Number(b.c.rarity==='SSR')-Number(a.c.rarity==='SSR'));
  const deck=cards.find(c=>c.deck),own=cards.find(c=>c.own);
  const otherUmas=repo.getAllUmas().filter(approved).filter(u=>u.awakeningSkills?.some(s=>matches(s.skillName,meta)));
  const sources=cards.slice(0,3).map(({c,kind,own,deck})=>c.name+' · '+c.title+' ('+kind+(deck?', no deck':own?', no inventário':'')+')');
  if(!cards.length) sources.push(...otherUmas.slice(0,3).map(u=>u.name+' · '+u.title+' (Awakening próprio)'));
  if(deck)return {status:'deck',label:'Fonte no deck',sources};
  if(savedWhite.length)return {status:'saved',label:'White Spark em Parent salvo',sources:savedWhite.slice(0,3).map(p=>{const u=repo.getUma(p.umaId);return u.name+' · '+u.title;})};
  if(own)return {status:'owned',label:'Carta própria fora do deck',sources};
  if(cards.length)return {status:'missing',label:'Buscar carta / empréstimo',sources};
  if(otherUmas.length)return {status:'otherUma',label:'Exclusiva de outra Uma no catálogo Global',sources};
  // White skills can also be planned as sparks, but only if a matching saved lineage is actually present.
  if(meta.rarity==='white')return {status:'unknown',label:'Buscar hint / White Spark; fonte não verificada aqui',sources};
  return {status:'unknown',label:'Sem fonte verificada no catálogo',sources};
}

const availableStatuses=new Set(['native','deck','saved','career','inherit','locked']);
const changeStatuses=new Set(['owned','missing']);
export const cmSkillAvailable=source=>availableStatuses.has(source?.status);
export const cmSkillRequiresChange=source=>changeStatuses.has(source?.status);
const accessRank={native:7,deck:7,saved:6,career:7,inherit:5,locked:4,owned:3,missing:2};
// One option per actual family. A Gold and its white prerequisite are not two independent buys.
const distinctFamilies=opts=>{
  const ranked=[...opts].sort((a,b)=>(accessRank[b.source.status]||0)-(accessRank[a.source.status]||0)||Number(b.meta.rarity==='gold')-Number(a.meta.rarity==='gold'));
  const seen=new Set();
  return ranked.filter(o=>{const key=o.meta.groupId||o.meta.id;if(seen.has(key))return false;seen.add(key);return true;});
};

export function personalizedCmEssentialGroups(edition,style,ctx) {
  const facts=cmCourseFacts(edition,style);
  const resolve=meta=>({meta,source:cmEssentialSources(meta,ctx)});
  return cmEssentialGroups(edition,style).map(g=>{
    const all=g.options.map(resolve);
    let ready=distinctFamilies(all.filter(o=>cmSkillAvailable(o.source)));
    let changes=distinctFamilies(all.filter(o=>cmSkillRequiresChange(o.source)));
    let fallback=false;
    if(g.id==='accel'&&ctx.uma&&!ready.length){
      // If the nominal Gold is exclusive or absent from the selected deck,
      // use a legal secondary route rather than imply this Uma can learn it.
      const alternateIds=style==='PaceChaser'?['201901','201902','200491','200492']:
        style==='LateBloomer'?['200601','200602','200491','200492']:
        style==='EndRunner'?['200642','200491','200492']:
        ['200491','200492'];
      const alternatives=alternateIds.map(id=>lookupSkillMeta(id)).filter(m=>cmSkillCompatible(m,edition,style,facts)).map(resolve);
      ready=distinctFamilies(alternatives.filter(o=>cmSkillAvailable(o.source)));
      changes=distinctFamilies([...changes,...alternatives.filter(o=>cmSkillRequiresChange(o.source))]);
      fallback=true;
    }
    const activeIds=new Set(ready.map(o=>o.meta.id));
    changes=changes.filter(o=>!activeIds.has(o.meta.id));
    const unreachable=all.filter(o=>!cmSkillAvailable(o.source)&&!cmSkillRequiresChange(o.source)).length;
    let note=g.note;
    if(g.id==='accel'&&ctx.uma){
      if(fallback)note='A rota ideal não está disponível nesta build. As alternativas abaixo têm fonte verificável; a ativação e a janela são condicionais.';
      else if(ready.some(o=>o.meta.id==='202482')&&!ready.some(o=>o.meta.id==='202481'))note='A versão branca pode ser obtida pela fonte indicada. Exige proximidade da líder antes da fase final e tem aceleração menor que a Gold.';
      else if(ready.some(o=>o.meta.id==='202422')&&!ready.some(o=>o.meta.id==='202421'))note='A versão branca é alternativa de menor potência; requer last spurt e posição compatível, além de margem de HP.';
      else if(ready.some(o=>o.meta.id==='200642')&&!ready.some(o=>o.meta.id==='200641'))note='A versão branca é a opção disponível, mais fraca. Precisa iniciar last spurt em reta.';
    }
    return {...g,note,options:ready,changes,unreachable,fallback};
  }).filter(g=>g.options.length||g.changes.length||g.id==='accel');
}