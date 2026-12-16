// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import DeckBuildingGuidePanel from '../compare/DeckBuildingGuidePanel';
import { DECK_RECIPES, DECK_TYPES, DECK_DISTANCES } from '../../data/deckBuildingPlaybook';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('Como Montar Decks', () => {
  it('cada combinação de cenário e distância tem exatamente seis vagas', () => {
    expect(DECK_RECIPES).toHaveLength(5);
    for (const scenario of DECK_RECIPES) {
      expect(scenario.counts).toHaveLength(DECK_DISTANCES.length);
      for (const counts of scenario.counts) {
        expect(counts).toHaveLength(DECK_TYPES.length);
        expect(counts.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
        expect(counts.reduce((sum, count) => sum + count, 0)).toBe(6);
        expect(counts.at(-1)).toBe(scenario.link ? 1 : 0);
      }
    }
  });

  it('responde a distância e abre o guia do cenário selecionado', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    const openScenario = vi.fn();
    try {
      act(() => root.render(<DeckBuildingGuidePanel onOpenScenarioGuide={openScenario} />));
      const [scenario, distance] = container.querySelectorAll('select');
      act(() => {
        scenario.value = 'scenario_ura';
        scenario.dispatchEvent(new Event('change', { bubbles: true }));
        distance.value = 'Long';
        distance.dispatchEvent(new Event('change', { bubbles: true }));
      });
      const slots = Array.from(container.querySelectorAll('[aria-label="Seis vagas do deck de exemplo"] li'));
      expect(slots).toHaveLength(6);
      expect(slots.filter((slot) => slot.textContent.includes('Stamina'))).toHaveLength(2);
      expect(slots.some((slot) => slot.textContent.includes('Apoio'))).toBe(false);
      const shortcut = Array.from(container.querySelectorAll('button')).find((b) => b.textContent.includes('Ver guia deste cenário'));
      act(() => shortcut.click());
      expect(openScenario).toHaveBeenCalledWith('scenario_ura');
    } finally {
      act(() => root.unmount());
      container.remove();
    }
  });
});
