
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import InventoryParentsTray from '../inventory/InventoryParentsTray';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const parents = Array.from({ length: 13 }, (_, i) => ({
  id: 'par_test_' + i,
  umaId: 'uma_100601',
  note: 'Parent ' + (i + 1),
  source: 'owned',
  ownBlueStat: 'Speed',
  ownBlueStars: 3,
  ownPinkAptitude: 'Mile',
  ownPinkStars: 2,
  uniqueStars: 0,
  ownWhiteSparks: [{ name: 'Groundwork', stars: 2 }],
  legacyOrigin: [null, null],
}));
const repo = { getUma: () => ({ id: 'uma_100601', name: 'Oguri Cap', baseRarity: 3 }) };
const noop = () => {};

function Harness() {
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');
  const filtered = parents.filter((parent) => !search || parent.note === search);
  return (
    <InventoryParentsTray repo={repo} ownedParents={parents} filteredOwnedParents={filtered}
      normalizedParentSearch={search} inventoryParentSearch={search} setInventoryParentSearch={setSearch}
      inventoryParentBlueFilter="ALL" setInventoryParentBlueFilter={noop}
      inventoryParentSourceFilter="ALL" setInventoryParentSourceFilter={noop}
      isParentsTrayOpen setIsParentsTrayOpen={noop}
      selectedDeleteParentIds={selected} setSelectedDeleteParentIds={setSelected}
      selectedParentSet={new Set(selected)} toggleDeleteParentSelection={noop} handleBulkDeleteParents={noop}
      handleRemoveParent={noop} openAddParentModal={noop} openEditParentModal={noop} />
  );
}

describe('Parents inventory pagination and compact cards', () => {
  it('shows 12 per page, selects only that page and resets when a filter changes', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const click = (element) => act(() => element.click());
    const details = () => container.querySelectorAll('button[aria-haspopup="dialog"]');
    const page = (number) => container.querySelector('nav button[aria-label="Página ' + number + '"]');
    try {
      act(() => root.render(<Harness />));
      expect(details()).toHaveLength(12);
      expect(container.querySelector('table[aria-label="White Sparks por origem e total"]')).toBeNull();
      const selectPage = Array.from(container.querySelectorAll('button')).find((button) => button.textContent.includes('Selecionar página (12)'));
      click(selectPage);
      expect(container.querySelectorAll('[role="checkbox"][aria-checked="true"]')).toHaveLength(12);
      click(page(2));
      expect(details()).toHaveLength(1);
      expect(container.querySelectorAll('[role="checkbox"][aria-checked="true"]')).toHaveLength(0);
      expect(container.textContent).toContain('12 parentes selecionados');
      const search = container.querySelector('input[placeholder*="Buscar parente"]');
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(search, 'Parent 1');
        search.dispatchEvent(new Event('input', { bubbles: true }));
      });
      expect(details()).toHaveLength(1);
      expect(container.textContent).toContain('Parent 1');
      expect(container.querySelector('nav[aria-label*="Parents"]')).toBeNull();
      click(container.querySelector('button[aria-label="Limpar busca de parentes"]'));
      expect(details()).toHaveLength(12);
    } finally {
      act(() => root.unmount());
      container.remove();
    }
  });
});
