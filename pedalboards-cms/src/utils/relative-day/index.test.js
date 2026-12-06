// Utils
import { formatDay, formatRelativeDay, readApiDate } from '.';

// Saturday 6 December 2026, mid-morning in the time zone of the tests
const NOW = new Date(2026, 11, 6, 10, 0);

// An ISO text of a local time, as the API gives its dates
const toIso = ({ month = 11, day, hour = 12 }) => new Date(2026, month, day, hour).toISOString();

describe('readApiDate', () => {
  it('reads an ISO text', () => {
    expect(readApiDate('2026-11-14T09:30:00.000Z')?.toISOString()).toBe('2026-11-14T09:30:00.000Z');
  });

  it.each(['', '  ', 'not a date', null, undefined, 1733480000000, {}])('gives null for %j', value => {
    expect(readApiDate(value)).toBeNull();
  });
});

describe('formatDay', () => {
  it('writes a day of this year without its year', () => {
    expect(formatDay({ date: toIso({ month: 10, day: 14 }), now: NOW })).toBe('14 November');
  });

  it('writes a day of another year with its year', () => {
    expect(formatDay({ date: new Date(2025, 2, 3, 12).toISOString(), now: NOW })).toBe('3 March 2025');
  });

  it.each(['', 'soon', null])('writes nothing for %j', date => {
    expect(formatDay({ date, now: NOW })).toBe('');
  });

  it('counts from the current time by default', () => {
    expect(formatDay({ date: new Date().toISOString() })).not.toBe('');
  });
});

describe('formatRelativeDay', () => {
  it.each([
    [{ day: 6, hour: 1 }, 'today'],
    [{ day: 6, hour: 23 }, 'today'],
    [{ day: 5, hour: 23 }, 'yesterday'],
    [{ day: 4, hour: 0 }, '2 days ago'],
    [{ day: 30, month: 10 }, '6 days ago'],
    [{ day: 29, month: 10 }, 'on 29 November']
  ])('writes %j as %s', (time, text) => {
    expect(formatRelativeDay({ date: toIso(time), now: NOW })).toBe(text);
  });

  it('writes a day of another year with its year', () => {
    expect(formatRelativeDay({ date: new Date(2025, 11, 30, 12).toISOString(), now: NOW })).toBe('on 30 December 2025');
  });

  it.each([undefined, 'yesterday', 42])('writes nothing for %j', date => {
    expect(formatRelativeDay({ date, now: NOW })).toBe('');
  });
});
