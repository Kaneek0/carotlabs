import { describe, expect, it } from 'vitest';
import { findSkillIconId } from './skillIconCatalog';

describe('Global skill icons', () => {
  it('matches normal, gold, and evolved forms to the game icon', () => {
    expect(findSkillIconId('Tail Held High')).toBe('20011');
    expect(findSkillIconId('  Professor   of Curvature  ')).toBe('20012');
    expect(findSkillIconId('An Earnest Breather')).toBe('20026');
  });

  it('does not assign unrelated icons to unknown skills', () => {
    expect(findSkillIconId('Fake skill')).toBeNull();
  });
});
