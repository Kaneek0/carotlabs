import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

export default function GameSkillIcon({ iconId, className = 'size-7' }) {
  const [failedIcon, setFailedIcon] = useState(null);
  return (
    <span className={'inline-flex shrink-0 items-center justify-center ' + className} aria-hidden="true">
      {iconId && failedIcon !== iconId ? (
        <img alt="" width="32" height="32" className="size-full object-contain" loading="lazy" decoding="async"
          src={import.meta.env.BASE_URL + 'vendor/umalator/skill-icons/utx_ico_skill_' + iconId + '.png'}
          onError={() => setFailedIcon(iconId)} data-skill-icon={iconId} />
      ) : <Sparkles className="size-3.5 text-ink-muted" />}
    </span>
  );
}
