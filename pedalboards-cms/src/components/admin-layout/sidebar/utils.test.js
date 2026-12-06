// Utils
import { toPendingCount } from './utils';

describe('toPendingCount', () => {
  it('reads the count of the pending proposals', () => {
    expect(toPendingCount({ pending: 3, changes_requested: 1, approved: 0, rejected: 2 })).toBe(3);
  });

  it.each([
    [{ pending: 0 }],
    [{ pending: -1 }],
    [{ pending: 2.5 }],
    [{ pending: '3' }],
    [{}],
    [null],
    [undefined],
    ['3']
  ])('gives 0 for %j', (counts) => {
    expect(toPendingCount(counts)).toBe(0);
  });
});
