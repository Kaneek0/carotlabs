import { expect, it } from 'vitest';
import { createRaceLabSetup } from './raceLabSetup';
import { getRaceLabEdition, RACE_LAB_EDITIONS } from './raceLabFlow';

it('carries the exact CM edition, outfit, strategy and debuff role to the replay', () => {
  const original = { revision: 5, draftSlots: [{ umaId: 'uma_100101' }] };
  const setup = createRaceLabSetup(original, { editionNumber: 23, style: 'LateBloomer', umaId: 'uma_106001', role: 'debuff', origin: true });
  expect(setup).toEqual({
    editionNumber: 23, style: 'LateBloomer', umaId: 'uma_106001', role: 'debuff',
    origin: { editionNumber: 23, style: 'LateBloomer' }, draftSlots: null, revision: 6,
  });
  expect(original.draftSlots).toHaveLength(1);
  expect(getRaceLabEdition(setup.editionNumber)).toMatchObject({ track: 'Nakayama', meters: 2000 });
  expect(createRaceLabSetup(setup, { editionNumber: 10, style: 'FrontRunner' })).toMatchObject({
    umaId: null, origin: { editionNumber: 23, style: 'LateBloomer' }, editionNumber: 10,
  });
});
it('supports a direct visit and does not list Longchamp without a Global course map', () => {
  expect(getRaceLabEdition(null).number).toBe(23);
  expect(RACE_LAB_EDITIONS.some(({ track }) => track === 'Longchamp')).toBe(false);
  expect(RACE_LAB_EDITIONS.some(({ number }) => number === 24)).toBe(true);
});
