import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function numberedPages(page, pageCount) {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, 4, 'after', pageCount];
  if (page >= pageCount - 2) return [1, 'before', pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
  return [1, 'before', page - 1, page, page + 1, 'after', pageCount];
}

const buttonClass = 'inline-flex h-9 w-9 items-center justify-center rounded-control border border-line bg-surface text-xs font-bold text-ink-secondary hover:border-line-strong disabled:opacity-50';

export default function InventoryPagination({ label, pagination, bottom = false }) {
  const { items, page, pageCount, start, total, topRef, changePage } = pagination;
  if (pageCount < 2) return null;
  const go = (next) => changePage(next, bottom);
  return (
    <nav ref={bottom ? undefined : topRef} className="scroll-mt-24 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-1"
      aria-label={`Páginas de ${label} (${bottom ? 'fim' : 'início'})`}>
      <span className="text-xs font-semibold text-ink-secondary tabular-nums" aria-live={bottom ? undefined : 'polite'}>
        Exibindo {start + 1}–{start + items.length} de {total} {label}
      </span>
      <div className="flex flex-wrap items-center gap-1">
        <button type="button" className={buttonClass} disabled={page === 1}
          aria-label="Página anterior" onClick={() => go(page - 1)}>
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        {numberedPages(page, pageCount).map((number) => typeof number === 'number' ? (
          <button key={number} type="button" aria-label={`Página ${number}`}
            aria-current={number === page ? 'page' : undefined} onClick={() => go(number)}
            className={`${buttonClass} ${number === page ? 'editorial-badge' : ''}`}>
            {number}
          </button>
        ) : <span key={number} className="px-1 text-xs text-ink-muted" aria-hidden="true">…</span>)}
        <button type="button" className={buttonClass} disabled={page === pageCount}
          aria-label="Próxima página" onClick={() => go(page + 1)}>
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
