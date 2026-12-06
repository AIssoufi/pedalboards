// Utils
import { toDecisionLine } from './utils';

// Saturday 6 December 2026, mid-morning in the time zone of the tests
const NOW = new Date(2026, 11, 6, 10, 0);

// An ISO text of a local day of 2026, at noon
const onDay = ({ month, day }) => new Date(2026, month, day, 12).toISOString();

describe('toDecisionLine', () => {
  it.each([
    [{ status: 'changes_requested', decidedAt: onDay({ month: 11, day: 5 }) }, 'You asked for changes yesterday.'],
    [{ status: 'approved', decidedAt: onDay({ month: 10, day: 14 }) }, 'Approved on 14 November.'],
    [{ status: 'rejected', decidedAt: onDay({ month: 10, day: 20 }) }, 'Rejected on 20 November.']
  ])('tells when %j was answered', (submission, line) => {
    expect(toDecisionLine({ submission, now: NOW })).toBe(line);
  });

  it.each([
    [{ status: 'changes_requested', decidedAt: null }, 'You asked for changes.'],
    [{ status: 'approved', decidedAt: 'soon' }, 'Approved.'],
    [{ status: 'rejected' }, 'Rejected.'],
    [{ status: 'pending' }, ''],
    [null, ''],
    [undefined, '']
  ])('reads %j safely', (submission, line) => {
    expect(toDecisionLine({ submission, now: NOW })).toBe(line);
  });
});
