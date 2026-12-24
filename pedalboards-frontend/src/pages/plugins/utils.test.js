// Utils
import { buildListKey, buildResultsStatus, countActiveFilters } from './utils';

const EMPTY_CATALOGUE_TEXT = 'No plugins in the catalogue yet.';

describe('buildResultsStatus', () => {
  it.each([
    [1, '1 plugin found'],
    [2, '2 plugins found'],
    [10, '10 plugins found'],
    [125, '125 plugins found']
  ])('reads %i as %j', (pluginCount, expected) => {
    expect(buildResultsStatus({ pluginCount })).toBe(expected);
  });

  it('says that the catalogue is empty for no plugin', () => {
    expect(buildResultsStatus({ pluginCount: 0 })).toBe(EMPTY_CATALOGUE_TEXT);
  });

  it('reads the empty state that the page shows for no plugin', () => {
    expect(buildResultsStatus({ pluginCount: 0, emptyText: 'No favourites yet.' })).toBe('No favourites yet.');
  });

  it('reads the count, not the empty state, once plugins are found', () => {
    expect(buildResultsStatus({ pluginCount: 2, emptyText: 'No favourites yet.' })).toBe('2 plugins found');
  });

  it.each([null, '', '  ', 3])('says that the catalogue is empty for the empty state %j', (emptyText) => {
    expect(buildResultsStatus({ pluginCount: 0, emptyText })).toBe(EMPTY_CATALOGUE_TEXT);
  });

  it.each([
    ['no params', undefined],
    ['empty params', {}],
    ['a missing count', { isLoading: false, hasFailed: false }]
  ])('says that the catalogue is empty for %s', (description, params) => {
    expect(buildResultsStatus(params)).toBe(EMPTY_CATALOGUE_TEXT);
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
    [{ system: 'windows' }, 1],
    [{ system: 'beos' }, 0],
    [{ system: 'linux', category: 'Delay', brands: ['MDA'], favouritesOnly: true }, 4],
    [{ brands: ['MDA'] }, 1],
    [{ category: '  ', brands: ['', 'MDA', 'mda'] }, 1],
    [{ search: { field: 'name', text: 'Gx' }, order: 'brand', page: 2 }, 0],
    [{ category: 'Delay', brands: ['MDA'], favouritesOnly: true }, 3],
    [{ favouritesOnly: true }, 1],
    [{ favouritesOnly: 'true' }, 0],
    [{ favouritesOnly: false }, 0],
    [{}, 0],
    [undefined, 0],
    [null, 0]
  ])('counts the filters of %j as %j', (query, expected) => {
    expect(countActiveFilters(query)).toBe(expected);
  });
});

describe('buildListKey', () => {
  it('keys a list by its query string alone when it shows every plugin', () => {
    expect(buildListKey({ search: 'q=Gx', query: { favouritesOnly: false }, favouriteIds: ['abgate'] })).toBe('q=Gx');
  });

  it('adds the favourites to the key of a list of the favourites only', () => {
    const key = buildListKey({
      search: 'favourites=only',
      query: { favouritesOnly: true },
      favouriteIds: ['abgate', 'mda-ambience']
    });

    expect(key).toBe('favourites=only#favourites=["abgate","mda-ambience"]');
  });

  it('gives another key once the favourites change', () => {
    const params = { search: 'favourites=only', query: { favouritesOnly: true } };

    expect(buildListKey({ ...params, favouriteIds: ['abgate'] }))
      .not.toBe(buildListKey({ ...params, favouriteIds: ['abgate', 'mda-ambience'] }));
  });

  it.each([
    ['no favourites', undefined, '[]'],
    ['favourites that are not a list', 'abgate', '[]'],
    ['bad and repeated ids', ['abgate', '', 42, 'abgate'], '["abgate"]']
  ])('keeps the valid ids of %s', (_case, favouriteIds, ids) => {
    expect(buildListKey({ search: 'favourites=only', query: { favouritesOnly: true }, favouriteIds }))
      .toBe(`favourites=only#favourites=${ids}`);
  });

  it('keys by the query string alone without a query', () => {
    expect(buildListKey({ search: '' })).toBe('');
  });
});
