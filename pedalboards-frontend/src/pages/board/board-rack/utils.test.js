// Constants
import { EMPTY_RACK_TEXT } from './constants';

// Utils
import { buildMatchStatus, buildNoMatchText } from './utils';

describe('buildNoMatchText', () => {
  it('quotes the trimmed filter', () => {
    expect(buildNoMatchText('  reverb ')).toBe('No plugin matches "reverb".');
  });

  it.each([[''], ['   '], [undefined], [null], [42]])('says the catalogue is empty for the filter %j', (text) => {
    expect(buildNoMatchText(text)).toBe(EMPTY_RACK_TEXT);
  });
});

describe('buildMatchStatus', () => {
  it.each([
    [0, '0 plugins match'],
    [1, '1 plugin matches'],
    [3, '3 plugins match']
  ])('counts %i plugins', (count, status) => {
    expect(buildMatchStatus({ text: 'chorus', count })).toBe(status);
  });

  it.each([[''], ['  '], [undefined]])('reads nothing for the blank filter %j', (text) => {
    expect(buildMatchStatus({ text, count: 3 })).toBe('');
  });

  it.each([[-1], [1.5], [Number.NaN], [undefined], ['3']])('counts no plugin for the count %j', (count) => {
    expect(buildMatchStatus({ text: 'chorus', count })).toBe('0 plugins match');
  });

  it('reads nothing when given no parameters', () => {
    expect(buildMatchStatus({})).toBe('');
  });
});
