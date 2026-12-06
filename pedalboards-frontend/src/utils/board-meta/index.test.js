// Utils
import { buildBoardMeta, countWords, formatUpdate } from '.';

const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'c-autofilter', isOn: false }];
const NOW = new Date(2026, 11, 5, 15, 0);

/**
 * Gives the ISO date of a day of December 2026, at noon in the time zone of the tests.
 *
 * @param {number} day - Day of the month.
 * @param {number} [month] - Month, from 0. @default 11
 * @param {number} [year] - Year. @default 2026
 * @returns {string} The date.
 */
const isoDate = (day, month = 11, year = 2026) => new Date(year, month, day, 12).toISOString();

describe('countWords', () => {
  it.each([[0, '0 boards'], [1, '1 board'], [2, '2 boards']])('counts %i', (count, text) => {
    expect(countWords({ count, word: 'board' })).toBe(text);
  });
});

describe('formatUpdate', () => {
  it.each([
    [5, 'updated today'],
    [4, 'updated yesterday'],
    [3, 'updated 2 days ago'],
    [-1, 'updated 6 days ago'],
    [28, 'updated today']
  ])('tells a change on day %i', (day, text) => {
    const date = day > 0 ? isoDate(day) : isoDate(29, 10);
    const now = day === 28 ? new Date(2026, 11, 27, 9) : NOW;

    expect(formatUpdate({ date, now })).toBe(text);
  });

  it('tells a change of the week before as last week', () => {
    expect(formatUpdate({ date: isoDate(28, 10), now: NOW })).toBe('updated last week');
  });

  it('tells an older change by its date, and its year when it is not this one', () => {
    expect(formatUpdate({ date: isoDate(18, 10), now: NOW })).toBe('updated on 18 November');
    expect(formatUpdate({ date: isoDate(2, 10, 2025), now: NOW })).toBe('updated on 2 November 2025');
  });

  it('tells a change in the future, from a clock ahead, as today', () => {
    expect(formatUpdate({ date: isoDate(9), now: NOW })).toBe('updated today');
  });

  it.each([[''], ['not a date'], [null], [undefined], [42]])('tells nothing for %j', (date) => {
    expect(formatUpdate({ date, now: NOW })).toBe('');
  });
});

describe('buildBoardMeta', () => {
  it('counts the pedals and tells when the board changed', () => {
    expect(buildBoardMeta({ board: { pedals: CHAIN, updatedAt: isoDate(3) }, now: NOW })).toBe('2 pedals, updated 2 days ago');
    expect(buildBoardMeta({ board: { pedals: [CHAIN[0]], updatedAt: isoDate(5) }, now: NOW })).toBe('1 pedal, updated today');
  });

  it('tells an empty chain, and a board without a date', () => {
    expect(buildBoardMeta({ board: { pedals: [] }, now: NOW })).toBe('No pedal');
    expect(buildBoardMeta({ board: {}, now: NOW })).toBe('No pedal');
  });
});
