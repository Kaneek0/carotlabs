// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { SupportCardStatsStrip } from '../visuals/SupportCardVisuals';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('bônus de atributos das cartas', () => {
  it.each(['chips', 'grid', 'inline'])('usa a paleta de cada atributo em %s', (variant) => {
    const container = document.createElement('div');
    const root = createRoot(container);
    const statBonus = { Speed: 1, Stamina: 2, Power: 3, Guts: 4, Wisdom: 5, Unknown: 6, Wit: 0 };
    try {
      act(() => root.render(<SupportCardStatsStrip variant={variant} stats={{ statBonus }} />));
      const themedPills = container.querySelector('.support-card-stat-pills');
      expect(Boolean(themedPills)).toBe(variant !== 'inline');
      const spans = Array.from(container.querySelectorAll('span'));
      for (const [text, key] of [
        ['+1 Speed', 'speed'],
        ['+2 Stamina', 'stamina'],
        ['+3 Power', 'power'],
        ['+4 Guts', 'guts'],
        ['+5 Wit', 'wit'],
      ]) {
        const bonus = spans.find((span) => span.textContent === text);
        expect(bonus?.classList.contains('text-stat-' + key + '-text')).toBe(true);
        expect(bonus?.classList.contains('bg-stat-' + key + '-bg')).toBe(variant !== 'inline');
      }
      expect(spans.find((span) => span.textContent === '+6 Unknown')?.classList.contains('text-ink-secondary')).toBe(true);
      expect(container.textContent).not.toContain('+0 Wit');
    } finally {
      act(() => root.unmount());
    }
  });
});
