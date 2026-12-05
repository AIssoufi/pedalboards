// Utils
import { formatCount, readApiStatus } from './utils';

describe('readApiStatus', () => {
  it.each(['checking', 'connected', 'unreachable'])('keeps the state %p', apiStatus => {
    expect(readApiStatus(apiStatus)).toBe(apiStatus);
  });

  it.each(['online', '', null, undefined, 42])('gives checking for %p', apiStatus => {
    expect(readApiStatus(apiStatus)).toBe('checking');
  });
});

describe('formatCount', () => {
  it.each([[0, '0'], [50, '50'], [1250, '1,250']])('formats %p as %p', (count, expected) => {
    expect(formatCount(count)).toBe(expected);
  });

  it.each([-1, 2.5, NaN, '50', null, undefined])('gives 0 for %p', count => {
    expect(formatCount(count)).toBe('0');
  });
});
