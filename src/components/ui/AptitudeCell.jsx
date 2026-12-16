import React from 'react';
import { resolveAptitudeStyle } from './uiConfig';

export function AptitudeCell({
  rank,
  label = null,
  compact = false,
  tone = 'default',
  className = '',
  ...rest
}) {
  const normalized = String(rank || '—').trim().toUpperCase();
  const styles = resolveAptitudeStyle(normalized);
  const inventoryTone = tone === 'inventory';

  return (
    <span
      className={`inline-flex items-center justify-between gap-1.5 border rounded-chip font-bold ${
        compact ? 'px-2 py-0.5 text-2xs' : 'px-2.5 py-1 text-xs'
      } ${inventoryTone ? 'inventory-aptitude' : styles.cell} ${className}`.trim()}
      data-rank={inventoryTone ? normalized : undefined}
      {...rest}
    >
      {label && <span className={`font-semibold truncate ${inventoryTone ? '' : 'text-ink-secondary'}`}>{label}</span>}
      <span className={`font-mono font-extrabold leading-none ${inventoryTone ? '' : styles.letter}`}>
        {normalized}
      </span>
    </span>
  );
}
