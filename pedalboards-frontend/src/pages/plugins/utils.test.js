// Constants
import { EMPTY_STATE_TEXT } from '../../constants/search';

// Utils
import { buildResultsStatus, countActiveFilters } from './utils';

describe('buildResultsStatus', () => {
  it.each([
    [1, '1 plugin found'],
    [2, '2 plugins found'],
    [10, '10 plugins found'],
    [125, '125 plugins found']
  ])('reads %i as %j', (pluginCount, expected) => {
    expect(buildResultsStatus({ pluginCount })).toBe(expected);
  });

  it('reads the empty state for no plugin', () => {
    expect(buildResultsStatus({ pluginCount: 0 })).toBe(EMPTY_STATE_TEXT);
  });

  it.each([
    ['no params', undefined],
    ['empty params', {}],
    ['a missing count', { isLoading: false, hasFailed: false }]
  ])('reads the empty state for %s', (description, params) => {
    expect(buildResultsStatus(params)).toBe(EMPTY_STATE_TEXT);
  });

  it.each([
    ['a list', { pluginCount: 3, isLoading: true }],
    ['the first list', { pluginCount: 0, isLoading: true }],
    ['a new search after a failure', { pluginCount: 3, isLoading: true, hasFailed: true }]
  ])('reads the waiting while %s loads', (description, params) => {
    expect(buildResultsStatus(params)).toBe('Loading plugins');
  });

  it.each([
    ['after a failure', { pluginCount: 3, hasFailed: true }],
    ['after a failure with no plugin', { pluginCount: 0, hasFailed: true }]
  ])('reads nothing %s', (description, params) => {
    expect(buildResultsStatus(params)).toBe('');
  });
});

describe('countActiveFilters', () => {
  it.each([
    [{ category: 'Delay', brands: ['MDA', 'TAP'] }, 3],
    [{ category: 'Delay', brands: [] }, 1],
    [{ brands: ['MDA'] }, 1],
    [{ category: '  ', brands: ['', 'MDA', 'mda'] }, 1],
    [{ search: { field: 'name', text: 'Gx' }, order: 'brand', page: 2 }, 0],
    [{}, 0],
    [undefined, 0],
    [null, 0]
  ])('counts the filters of %j as %j', (query, expected) => {
    expect(countActiveFilters(query)).toBe(expected);
  });
});
