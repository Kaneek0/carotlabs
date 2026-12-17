import React from 'react';

const PANEL_TRIM = 'border-t-4 border-t-[var(--panel-trim)]';

export function Panel({
  as: Component = 'div',
  variant = 'panel',
  accent = 'theme',
  title = null,
  subtitle = null,
  right = null,
  scenarioId = undefined,
  className = '',
  children,
  ...rest
}) {
  const baseClass =
    variant === 'subpanel'
      ? 'bg-subsurface border border-line rounded-control'
      : `bg-surface border border-line rounded-card shadow-paper ${
          accent === false || accent === 'none' ? '' : PANEL_TRIM
        }`;

  return (
    <Component
      data-scenario={scenarioId || undefined}
      className={`${baseClass} min-w-0 ${className}`.trim()}
      {...rest}
    >
      {(title || subtitle || right) && (
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            {title && (
              <h3 className="font-display font-extrabold text-ink text-base leading-snug">
                {title}
              </h3>
            )}
            {subtitle && <p className="text-xs text-ink-secondary mt-0.5">{subtitle}</p>}
          </div>
          {right && <div className="shrink-0 flex items-center gap-2">{right}</div>}
        </div>
      )}
      {children}
    </Component>
  );
}
