// Utils
import { buildFiltersButtonName, buildShowResultsText } from './utils';

describe('buildFiltersButtonName', () => {
  it.each([[1, 'Filters (1 on)'], [3, 'Filters (3 on)']])('names the button with %j filters on', (count, name) => {
    expect(buildFiltersButtonName(count)).toBe(name);
  });

  it.each([0, -1, 2.5, '2', null, undefined])('names it "Filters" alone for %j', (count) => {
    expect(buildFiltersButtonName(count)).toBe('Filters');
  });
});

describe('buildShowResultsText', () => {
  it.each([
    [{ pluginCount: 12, isNarrowed: true }, 'Show 12 results'],
    [{ pluginCount: 1, isNarrowed: true }, 'Show 1 result'],
    [{ pluginCount: 0, isNarrowed: true }, 'Show 0 results'],
    [{ pluginCount: 50 }, 'Show 50 plugins'],
    [{ pluginCount: 1 }, 'Show 1 plugin']
  ])('reads %j as %j', (params, text) => {
    expect(buildShowResultsText(params)).toBe(text);
  });

  it.each([
    ['while the count is unknown', { pluginCount: 12, isCountKnown: false }],
    ['for a count that is not a whole number from 0', { pluginCount: -1 }],
    ['for a count given as a text', { pluginCount: '12' }],
    ['without params', undefined]
  ])('reads "Show results" %s', (_case, params) => {
    expect(buildShowResultsText(params)).toBe('Show results');
  });
});
