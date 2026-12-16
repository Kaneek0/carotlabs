// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import HowToPlayPanel from '../compare/HowToPlayPanel';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('Guia Como Jogar', () => {
  it('mostra cinco passos, mantém os detalhes recolhidos e abre os destinos do app', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    const openScenario = vi.fn();
    const openSimulator = vi.fn();
    const openTeamTrials = vi.fn();
    try {
      act(() => root.render(
        <HowToPlayPanel onOpenScenarioGuide={openScenario}
          onOpenSimulator={openSimulator} onOpenTeamTrials={openTeamTrials} />
      ));
      expect(container.querySelectorAll('ol > li')).toHaveLength(5);
      expect(container.textContent).toContain('Speed, Stamina, Power, Guts e Wit');
      expect(container.querySelectorAll('details')).toHaveLength(5);
      expect(container.querySelector('details[open]')).toBeNull();
      expect(container.querySelector('figure img')?.alt).toMatch(/Tela de carreira/);
      const buttons = Array.from(container.querySelectorAll('button'));
      const click = (label) => act(() => buttons.find((button) => button.textContent === label).click());
      click('Ver guia do URA Finale');
      click('Abrir Simulador');
      click('Abrir Team Trials');
      expect(openScenario).toHaveBeenCalledWith('scenario_ura');
      expect(openSimulator).toHaveBeenCalledOnce();
      expect(openTeamTrials).toHaveBeenCalledOnce();
    } finally {
      act(() => root.unmount());
      container.remove();
    }
  });
});
