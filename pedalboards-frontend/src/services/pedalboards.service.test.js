import { jsonResponse } from '../test-utils/fetch';
import { FIRST_PAGE } from '../utils/page/constants';
import { DEFAULT_PAGE_SIZE } from './constants';
import PedalboardService from './pedalboards.service';

const fetchedUrl = () => String(window.fetch.mock.calls[0][0]);

beforeEach(() => {
  vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: {} }));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getPlugin', () => {
  it('keeps the id in one path segment', async () => {
    await PedalboardService.getPlugin('a/b?c#d e');

    expect(fetchedUrl()).toMatch(/\/api\/plugin\/a%2Fb%3Fc%23d%20e$/);
  });

  it('keeps a slug as it is', async () => {
    await PedalboardService.getPlugin('mda-overdrive');

    expect(fetchedUrl()).toMatch(/\/api\/plugin\/mda-overdrive$/);
  });
});

describe('findPlugins', () => {
  const fetchedParams = () => new URL(fetchedUrl()).searchParams;

  it('reads the page of the query with the page size', async () => {
    await PedalboardService.findPlugins({ query: { page: 3 }, pageSize: 20 });

    const { pathname, searchParams } = new URL(fetchedUrl());
    expect(pathname).toMatch(/\/api\/plugins$/);
    expect(searchParams.get('page')).toBe('3');
    expect(searchParams.get('pagesize')).toBe('20');
  });

  it.each([
    ['no parameters', undefined],
    ['an empty object', {}],
    ['undefined fields', { query: undefined, pageSize: undefined }],
    ['null fields', { query: null, pageSize: null }],
    ['a query without a page', { query: {} }]
  ])('reads the default page and page size for %s', async (description, params) => {
    await PedalboardService.findPlugins(params);

    expect(fetchedParams().get('page')).toBe(String(FIRST_PAGE));
    expect(fetchedParams().get('pagesize')).toBe(String(DEFAULT_PAGE_SIZE));
    expect(fetchedUrl()).not.toContain('filterby');
  });

  it('sends the search, the filters and the sort of the query', async () => {
    await PedalboardService.findPlugins({
      query: {
        search: { field: 'brand', text: 'A&B' }, category: 'Delay', brands: ['MDA', 'TAP'], order: 'brand', page: 2
      }
    });

    expect([...fetchedParams().entries()]).toEqual([
      ['page', '2'],
      ['pagesize', String(DEFAULT_PAGE_SIZE)],
      ['filterby[brand]', 'A&B'],
      ['category', 'Delay'],
      ['brand', 'MDA'],
      ['brand', 'TAP'],
      ['orderby', 'brand']
    ]);
  });

  it('searches the label of a plugin along with its name', async () => {
    await PedalboardService.findPlugins({ query: { search: { field: 'name', text: 'SPhaser' } } });

    expect(fetchedParams().get('filterby[name]')).toBe('SPhaser');
    expect(fetchedParams().get('filterby[label]')).toBe('SPhaser');
  });

  it('sends the favourites when the query lists them only', async () => {
    await PedalboardService.findPlugins({ query: { favouritesOnly: true, favouriteIds: ['abgate', 'mda-ambience'] } });

    expect(fetchedParams().getAll('id')).toEqual(['abgate', 'mda-ambience']);
  });

  it('answers an empty list without a request for the favourites only without a favourite', async () => {
    const answer = await PedalboardService.findPlugins({ query: { favouritesOnly: true, favouriteIds: [] } });

    expect(answer).toEqual({
      data: [], count: 0, currentPage: 1, numberPages: 0
    });
    expect(window.fetch).not.toHaveBeenCalled();
  });

  it.each([
    ['a query that is not an object', { query: 'brand=MDA' }],
    ['a blank search', { query: { search: { text: ' ' } } }]
  ])('sends no filter for %s', async (description, params) => {
    await PedalboardService.findPlugins(params);

    expect([...fetchedParams().keys()]).toEqual(['page', 'pagesize']);
  });
});

describe('findPluginsByIds', () => {
  const fetchedParams = () => new URL(fetchedUrl()).searchParams;

  it('reads the plugins of the ids on one page', async () => {
    await PedalboardService.findPluginsByIds(['rkr-distortion', 'abgate']);

    const { pathname, searchParams } = new URL(fetchedUrl());
    expect(pathname).toMatch(/\/api\/plugins$/);
    expect([...searchParams.entries()]).toEqual([
      ['page', '1'], ['pagesize', '2'], ['id', 'rkr-distortion'], ['id', 'abgate']
    ]);
  });

  it('sends each valid id once', async () => {
    await PedalboardService.findPluginsByIds(['a', 'a', '', 'b', 'c', 'd', 'e']);

    expect(fetchedParams().getAll('id')).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(fetchedParams().get('pagesize')).toBe('5');
  });

  it('sends up to 100 ids, as many as the API takes', async () => {
    await PedalboardService.findPluginsByIds(Array.from({ length: 120 }, (_value, index) => `plugin-${index}`));

    expect(fetchedParams().getAll('id')).toHaveLength(100);
    expect(fetchedParams().get('pagesize')).toBe('100');
  });

  it.each([[[]], [['', '  ']], [null], ['abgate']])('answers an empty list without a request for %j', async (ids) => {
    const answer = await PedalboardService.findPluginsByIds(ids);

    expect(answer).toEqual({
      data: [], count: 0, currentPage: 1, numberPages: 0
    });
    expect(window.fetch).not.toHaveBeenCalled();
  });
});

describe('getPublicBoard', () => {
  it('reads a public pedalboard by its slug', async () => {
    await PedalboardService.getPublicBoard('k7mq2x9pa4re');

    expect(new URL(fetchedUrl()).pathname).toMatch(/\/api\/boards\/k7mq2x9pa4re$/);
  });

  it('keeps a slug edited by hand in one path segment', async () => {
    await PedalboardService.getPublicBoard('a/b?c');

    expect(fetchedUrl()).toMatch(/\/api\/boards\/a%2Fb%3Fc$/);
  });
});

describe('getFacets', () => {
  it('reads the facets of the API', async () => {
    await PedalboardService.getFacets();

    expect(new URL(fetchedUrl()).pathname).toMatch(/\/api\/facets$/);
  });
});
