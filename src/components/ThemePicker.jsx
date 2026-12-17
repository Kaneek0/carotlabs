import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Palette } from 'lucide-react';
import { THEME_META, THEME_MODES } from '../hooks/useTheme';

export default function ThemePicker({ themeMode, onSelect }) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef(null);
  const triggerRef = useRef(null);
  const panelId = useId();
  const headingId = useId();
  const theme = THEME_META[themeMode];

  useEffect(() => {
    if (!open) return undefined;
    pickerRef.current?.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    const closeFromOutside = (event) => {
      if (!pickerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeFromOutside);
    return () => document.removeEventListener('pointerdown', closeFromOutside);
  }, [open]);

  const closeAndFocus = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div
      ref={pickerRef}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.stopPropagation();
          closeAndFocus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`Aparência: ${theme.label}`}
        title={`Aparência: ${theme.label}`}
        onClick={() => setOpen((previous) => !previous)}
        className="theme-picker-trigger min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:h-9 px-3 rounded-pill bg-surface border border-line-strong text-ink hover:bg-subsurface inline-flex items-center justify-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
      >
        <Palette aria-hidden="true" className="w-4 h-4 text-[var(--theme-accent)] shrink-0" />
        <span className="hidden sm:inline">{theme.shortLabel}</span>
        <ChevronDown
          aria-hidden="true"
          className={`w-3.5 h-3.5 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          id={panelId}
          role="group"
          aria-labelledby={headingId}
          className="theme-picker-panel tracen-menu-pop absolute mt-2 rounded-card bg-raised border border-line-strong p-2 z-50"
        >
          <div className="px-2 pt-1 pb-2">
            <p id={headingId} className="font-display text-sm font-bold text-ink">Aparência</p>
            <p className="text-xs text-ink-muted">Escolha uma paleta para todo o app.</p>
          </div>
          <ul className="space-y-1">
            {THEME_MODES.map((id) => {
              const meta = THEME_META[id];
              const active = themeMode === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      onSelect(id);
                      closeAndFocus();
                    }}
                    className={`theme-choice w-full flex items-center gap-2.5 px-2 py-1.5 min-h-[48px] rounded-control border text-left transition-colors ${
                      active
                        ? 'bg-surface border-[var(--theme-accent)]'
                        : 'border-transparent hover:bg-surface'
                    }`}
                  >
                    <span data-theme={id} aria-hidden="true" className="theme-swatch rounded-chip shrink-0">
                      <span />
                      <span />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-ink">{meta.label}</span>
                      <span className="block text-2xs text-ink-muted leading-tight">{meta.description}</span>
                    </span>
                    {active && <Check aria-hidden="true" className="w-4 h-4 text-[var(--theme-accent)] shrink-0" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
