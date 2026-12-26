import React, { Children, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Select } from './index';

const GAP = 6;
const MAX_HEIGHT = 246;

export default function AnimatedSelect({ children, value, onChange, className = '', ...props }) {
  const popupId = useId();
  const labelId = useId();
  const root = useRef(null);
  const trigger = useRef(null);
  const popup = useRef(null);
  const focusOnOpen = useRef(false);
  const [open, setOpen] = useState(false);
  const canFloat = typeof globalThis.HTMLElement?.prototype.showPopover === 'function';
  const groups = [];
  for (const child of Children.toArray(children)) {
    if (child?.type === 'optgroup') {
      groups.push({ label: child.props.label, items: Children.toArray(child.props.children)
        .filter((item) => item?.type === 'option').map((item) => ({
          ...item.props, disabled: child.props.disabled || item.props.disabled,
        })) });
    } else if (child?.type === 'option') {
      if (!groups.length || groups.at(-1).label) groups.push({ label: null, items: [] });
      groups.at(-1).items.push(child.props);
    }
  }
  const options = groups.flatMap(({ items }) => items);
  const selected = options.find((option) => String(option.value) === String(value));

  useLayoutEffect(() => {
    const menu = popup.current;
    if (!menu) return;
    if (!open) {
      if (!menu.matches(':popover-open')) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const timer = window.setTimeout(() => {
        if (menu.matches(':popover-open')) menu.hidePopover();
      }, reduced ? 0 : 170);
      return () => window.clearTimeout(timer);
    }

    function position(event) {
      if (event?.target && event.target !== window && event.target instanceof Node && menu.contains(event.target)) return;
      const rect = trigger.current.getBoundingClientRect();
      const availableBelow = window.innerHeight - rect.bottom - GAP * 2;
      const availableAbove = rect.top - GAP * 2;
      const height = Math.min(MAX_HEIGHT, options.length * 36 + 10);
      const above = availableBelow < height && availableAbove > availableBelow;
      const width = Math.min(window.innerWidth - 2 * GAP, Math.max(rect.width, 200));
      menu.style.width = `${width}px`;
      menu.style.left = `${Math.max(GAP, Math.min(rect.left, window.innerWidth - width - GAP))}px`;
      menu.style.maxHeight = `${Math.max(40, Math.min(MAX_HEIGHT, above ? availableAbove : availableBelow))}px`;
      menu.style.top = above ? 'auto' : `${rect.bottom + GAP}px`;
      menu.style.bottom = above ? `${window.innerHeight - rect.top + GAP}px` : 'auto';
    }

    position();
    if (!menu.matches(':popover-open')) {
      menu.showPopover();
      const current = menu.querySelector('[aria-pressed="true"]');
      if (current) menu.scrollTop += current.getBoundingClientRect().top - menu.getBoundingClientRect().top
        - (menu.clientHeight - current.offsetHeight) / 2;
    }
    if (focusOnOpen.current) {
      focusOnOpen.current = false;
      (menu.querySelector('[aria-pressed="true"]:not(:disabled)') || menu.querySelector('button:not(:disabled)'))?.focus();
    }
    window.addEventListener('scroll', position, true);
    window.addEventListener('resize', position);
    return () => {
      window.removeEventListener('scroll', position, true);
      window.removeEventListener('resize', position);
    };
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event) => { if (!root.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  if (!canFloat) return <Select value={value} onChange={onChange} className={className} {...props}>{children}</Select>;

  function close() {
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  }

  return (
    <span className="relative block min-w-0 max-w-full" ref={root}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => {
        const { key } = event;
        if (key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); close(); return; }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
        if (!open && (key === 'Home' || key === 'End')) return;
        event.preventDefault();
        if (!open) { focusOnOpen.current = true; setOpen(true); return; }
        const items = [...popup.current.querySelectorAll('button:not(:disabled)')];
        const index = items.indexOf(document.activeElement);
        const next = key === 'Home' ? 0 : key === 'End' ? items.length - 1
          : index < 0 ? (key === 'ArrowDown' ? 0 : items.length - 1)
          : (index + (key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
        items[next]?.focus();
      }}>
      <button type="button" ref={trigger} id={props.id} disabled={props.disabled}
        aria-label={props['aria-label']} aria-labelledby={props['aria-labelledby']}
        title={props.title} data-testid={props['data-testid']} aria-describedby={props['aria-label'] ? labelId : undefined}
        aria-controls={popupId} aria-expanded={open} onClick={() => setOpen((previous) => !previous)}
        className={`flex max-w-full min-w-0 items-center justify-between gap-2 rounded-control border border-line-strong bg-surface px-3 py-2 text-left text-sm font-semibold text-ink ${/(^|\s)w-/.test(className) ? '' : 'w-full'} ${className}`}>
        <span className="min-w-0 truncate" id={labelId}>{selected?.children}</span>
        <ChevronDown className="animated-drawer-chevron size-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
      </button>
      <span id={popupId} ref={popup} popover="manual" aria-hidden={!open} inert={!open}
        data-open={open} className="animated-select-pop overscroll-contain rounded-control border border-line-strong bg-surface p-1 shadow-paper">
        {groups.map(({ label, items }, index) => <span key={label || index} className="block" role={label ? 'group' : undefined} aria-label={label || undefined}>
          {label && <span className="block px-2 py-1.5 text-2xs font-black editorial-accent">{label}</span>}
          {items.map((option) => <button key={option.value} type="button"
          disabled={option.disabled} aria-pressed={String(option.value) === String(value)}
          className={`flex min-h-9 w-full items-center justify-between gap-2 rounded-control px-2 py-1 text-left text-xs font-bold ${String(option.value) === String(value) ? 'editorial-badge' : 'text-ink-secondary hover:bg-subsurface hover:text-ink'}`}
          onClick={() => { onChange?.({ target: { value: String(option.value) } }); close(); }}>
          <span className="min-w-0 break-words">{option.children}</span>
          {String(option.value) === String(value) && <Check className="size-3 shrink-0" aria-hidden="true" />}
          </button>)}
        </span>)}
      </span>
    </span>
  );
}
