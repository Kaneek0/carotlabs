import React from 'react';

export function Tabs({
  items = [],
  value,
  onChange,
  ariaLabel = 'Abas',
  className = '',
}) {
  return (
    <div
      className={`relative max-w-full bg-subsurface border border-line rounded-control ${className}`.trim()}
    >
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex flex-wrap items-center gap-1 p-1"
      >
        {items.map((item) => {
          const active = item.id === value;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(item.id)}
              className={`relative min-h-[36px] sm:min-h-0 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-chip text-xs font-bold whitespace-nowrap flex items-center gap-1.5 border-b-[3px] transition-colors ${
                active
                  ? 'bg-surface text-turf border-turf-solid shadow-paper-pressed'
                  : 'bg-transparent text-ink-secondary border-transparent hover:text-ink hover:bg-surface/60'
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge !== null && (
                <span className="font-mono text-2xs px-1.5 py-0.5 rounded-chip bg-subsurface text-ink-secondary">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
