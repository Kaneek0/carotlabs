import React from 'react';
import GameSkillIcon from './visuals/GameSkillIcon';
import { findSkillIconId } from '../engine/skills/skillIconCatalog';
import { lookupSkillMeta } from '../engine/SkillRecommender';

const variants={
  gold:{label:'Gold',frame:'border-gold-text/40 bg-gold-bg',badge:'text-gold-text'},
  evolved:{label:'Evoluída',frame:'border-sakura/40 bg-sakura-bg',badge:'text-sakura'},
  unique:{label:'Unique',frame:'border-stat-group-text/40 bg-stat-group-bg',badge:'text-stat-group-text'},
  inherited:{label:'Herdada',frame:'border-stat-friend-text/40 bg-stat-friend-bg',badge:'text-stat-friend-text'},
  recovery:{label:'Recovery',frame:'border-sky/40 bg-sky-bg',badge:'text-sky'},
  passive:{label:'Passiva',frame:'border-stat-wit-text/40 bg-stat-wit-bg',badge:'text-stat-wit-text'},
  normal:{label:'Branca',frame:'border-line bg-subsurface',badge:'text-ink-muted'},
};
const sourceTone={native:'text-turf',deck:'text-turf',saved:'text-turf',career:'text-ink-secondary',inherit:'text-sky',owned:'text-sky',locked:'text-gold-text',missing:'text-gold-text',otherUma:'text-gold-text',unknown:'text-ink-muted'};
export default function CmSkillCard({name,id,role,isGold=false,sourceType,source,statusText,sourceText,note,conditionalEvolution,compact=false,flat=false,additionalSources=false}) {
  const meta=lookupSkillMeta(id||name);
  const inherited=/^9\d{5}$/.test(String(id||meta?.id||'')) && source?.status!=='native' && sourceType!=='unique';
  const actualUnique=sourceType==='unique'||meta?.rarity==='unique'||(source?.status==='native'&&/^9\d{5}$/.test(String(id||'')));
  const kind=actualUnique?'unique':inherited?'inherited':meta?.isEvolved||conditionalEvolution?'evolved':isGold||meta?.rarity==='gold'?'gold':
    (role||meta?.role)==='Recuperação'?'recovery':(role||meta?.role)==='Passiva (Verde)'?'passive':'normal';
  const visual=variants[kind];
  const iconId=findSkillIconId(id||name)||findSkillIconId(name);
  const detail=additionalSources?undefined:sourceText||source?.sources?.[0];
  return <li className={'flex items-start gap-2.5 min-w-0 '+(flat?'py-1.5':'rounded-control border border-line bg-surface '+(compact?'p-2':'p-2.5'))} data-testid="cm-skill-card">
    <GameSkillIcon iconId={iconId} className={'size-10 p-1 rounded-control border '+visual.frame}/>
    <div className="min-w-0 flex-1 space-y-0.5">
      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        <p className="text-sm leading-snug font-extrabold text-ink break-words">{name}</p>
        <span className={'text-xs font-bold '+visual.badge}>{visual.label}</span>
      </div>
      {!additionalSources && (statusText||source?.label) && <p className={'text-xs font-bold break-words '+(sourceTone[source?.status]||'text-ink-secondary')}>{statusText||source.label}</p>}
      {role && <p className="text-xs text-ink-secondary">{role}</p>}
      {detail && <p className="text-xs text-ink-secondary break-words">{detail}</p>}
      {!additionalSources&&!sourceText&&source?.sources?.length>1 && <p className="text-xs text-ink-muted">+{source.sources.length-1} {source.sources.length===2?'fonte':'fontes'} em Outras fontes</p>}
      {additionalSources && <ul className="text-xs text-ink-secondary space-y-1 mt-1" data-testid="cm-additional-source-names">{source.sources.slice(1).map(text=><li key={text} className="break-words border-l border-line pl-2">{text}</li>)}</ul>}
      {note && <p className="text-xs font-bold editorial-accent">{note}</p>}
    </div>
  </li>;
}
