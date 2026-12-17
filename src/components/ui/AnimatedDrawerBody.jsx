import React, { useEffect, useState } from 'react';

const SETTLE_MS = 190;

export default function AnimatedDrawerBody({ open, id, className = '', children }) {
  const [retained, setRetained] = useState(open);
  const [settled, setSettled] = useState(open);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const start = window.setTimeout(() => {
      if (open) setRetained(true);
      else setSettled(false);
    }, 0);
    const finish = window.setTimeout(() => {
      setRetained(open);
      setSettled(open);
    }, reducedMotion ? 0 : SETTLE_MS);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(finish);
    };
  }, [open]);

  return (
    <div id={id} className="animated-drawer-body" data-open={open} data-settled={open && settled}
      inert={!open} aria-hidden={!open}>
      <div className="animated-drawer-clip">
        {(open || retained) && <div className={className}>
          {typeof children === 'function' ? children() : children}
        </div>}
      </div>
    </div>
  );
}
