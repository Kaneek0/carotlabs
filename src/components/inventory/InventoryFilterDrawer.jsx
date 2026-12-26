import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export default function InventoryFilterDrawer({ label, value, onChange, options }) {
  const id = useId();
  const root = useRef(null);
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  function close() {
    trigger.current?.focus();
    setOpen(false);
  }

  function onKeyDown(event) {
    if (!open) return;
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const buttons = [...root.current.querySelectorAll('[data-inventory-filter-option]')];
      const index = buttons.indexOf(document.activeElement);
      const next = index < 0 ? (event.key === 'ArrowDown' ? 0 : buttons.length - 1)
        : (index + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length;
      buttons[next]?.focus();
    }
  }

  return (
    <div ref={root} className="inventory-filter relative self-start min-w-32"
      onKeyDown={onKeyDown}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={trigger} type="button" aria-label={`${label}: ${selected?.label}`}
        aria-expanded={open} aria-controls={id} onClick={() => setOpen((previous) => !previous)}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-control border border-line-strong bg-surface px-2.5 text-xs font-bold text-ink">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          {selected?.icon}
          <span>{selected?.label}</span>
        </span>
        <ChevronDown className="inventory-filter-chevron size-3.5 text-ink-muted" aria-hidden="true" />
      </button>
      <div id={id} inert={!open} aria-hidden={!open} data-open={open} className="inventory-filter-panel">
        <div className="min-h-0 overflow-hidden">
          <div role="group" aria-label={label}
            className="mt-1 max-h-48 overflow-y-auto overscroll-contain rounded-control border border-line bg-surface p-1">
            {options.map((option) => (
              <button key={option.value} type="button" data-inventory-filter-option=""
                aria-pressed={option.value === value} onClick={() => { onChange(option.value); close(); }}
                className={`flex min-h-9 w-full items-center justify-between gap-1 rounded-control px-2 text-left text-xs font-bold ${option.value === value ? 'editorial-badge' : 'text-ink-secondary hover:bg-subsurface hover:text-ink'}`}>
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  {option.icon}
                  <span>{option.label}</span>
                </span>
                {option.value === value && <Check className="size-3 shrink-0" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
