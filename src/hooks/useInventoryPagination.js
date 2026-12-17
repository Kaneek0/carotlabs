import { useRef, useState } from 'react';

const PAGE_SIZE = 12;

export function useInventoryPagination(items, filterKey) {
  const [position, setPosition] = useState(() => ({ filterKey, page: 1 }));
  const topRef = useRef(null);
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = position.filterKey === filterKey ? Math.min(pageCount, position.page) : 1;
  const start = (page - 1) * PAGE_SIZE;

  // A changed search/filter is a new result set, even if cleared back to its old value.
  if (position.filterKey !== filterKey || position.page > pageCount) {
    setPosition({ filterKey, page });
  }

  function changePage(next, returnToTop) {
    if (next === page || next < 1 || next > pageCount) return;
    setPosition({ filterKey, page: next });
    if (returnToTop) {
      requestAnimationFrame(() => {
        topRef.current?.scrollIntoView({ block: 'start' });
        topRef.current?.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
      });
    }
  }

  return { items: items.slice(start, start + PAGE_SIZE), page, pageCount, start, total, topRef, changePage };
}
