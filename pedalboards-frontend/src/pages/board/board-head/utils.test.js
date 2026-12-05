// Constants
import { SHARED_NOTICE } from './constants';

// Utils
import { buildSharedNotice } from './utils';

describe('buildSharedNotice', () => {
  it('warns that copying replaces a board of several pedals', () => {
    expect(buildSharedNotice(3)).toBe(`${SHARED_NOTICE} Copying it replaces your pedalboard of 3 pedals.`);
  });

  it('counts a single pedal in the singular', () => {
    expect(buildSharedNotice(1)).toBe(`${SHARED_NOTICE} Copying it replaces your pedalboard of 1 pedal.`);
  });

  it.each([[0], [-2], [1.5], [Number.NaN], [undefined], [null], ['3']])(
    'only says the board is read only for the count %j',
    (count) => {
      expect(buildSharedNotice(count)).toBe(SHARED_NOTICE);
    }
  );
});
