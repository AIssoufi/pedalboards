// Constants
import { MAX_BRAND_COUNT, MAX_FACET_VALUE_LENGTH } from './constants';

// Utils
import {
  EMPTY_QUERY,
  buildCatalogueLink,
  buildCatalogueSearch,
  buildLastPageSearch,
  createCatalogueSearch,
  hasNoFavouriteToList,
  isFacetValue,
  isNarrowedQuery,
  isSameFacetValue,
  isSystem,
  isValidPage,
  parseCatalogueSearch,
  toApiParams,
  toBrandList
} from '.';

// Brands numbered from 1, more than the API takes for one facet
const MANY_BRANDS = Array.from({ length: MAX_BRAND_COUNT + 3 }, (_, index) => `Brand ${index + 1}`);
const TOO_LONG_VALUE = 'x'.repeat(MAX_FACET_VALUE_LENGTH + 1);

describe('isFacetValue', () => {
  it.each(['MDA', ' Delay ', 'C++', 'x'.repeat(MAX_FACET_VALUE_LENGTH)])('accepts %j', (value) => {
    expect(isFacetValue(value)).toBe(true);
  });

  it.each(['', '   ', TOO_LONG_VALUE, undefined, null, 42, ['MDA'], {}])('refuses %j', (value) => {
    expect(isFacetValue(value)).toBe(false);
  });
});

describe('isSystem', () => {
  it.each(['linux', 'windows', 'macos'])('accepts %j', (value) => {
    expect(isSystem(value)).toBe(true);
  });

  it.each(['', 'beos', 'Windows', ' linux', 'constructor', undefined, null, 42, ['linux'], {}])('refuses %j', (value) => {
    expect(isSystem(value)).toBe(false);
  });
});

describe('isSameFacetValue', () => {
  it.each([
    ['MDA', 'MDA', true],
    ['mda', 'MDA', true],
    ['MDA', 'TAP', false],
    ['MDA', undefined, false],
    [null, null, false]
  ])('compares %j and %j as %j', (first, second, expected) => {
    expect(isSameFacetValue({ first, second })).toBe(expected);
  });
});

describe('createCatalogueSearch', () => {
  it('keeps the field and the text without its spaces', () => {
    expect(createCatalogueSearch({ field: 'brand', text: ' Gx ' })).toEqual({ field: 'brand', text: 'Gx' });
  });

  it.each([undefined, 'label', 'categories', 42])('searches the name for the field %j', (field) => {
    expect(createCatalogueSearch({ field, text: 'Gx' })).toEqual({ field: 'name', text: 'Gx' });
  });

  it.each([undefined, '', '   ', 42, null])('gives no search for the text %j', (text) => {
    expect(createCatalogueSearch({ field: 'brand', text })).toBeNull();
  });

  it('caps the text at the limit of the API', () => {
    const { text } = createCatalogueSearch({ text: 'é'.repeat(100) });

    expect(text.length).toBeLessThan(100);
  });

  it('gives no search without params', () => {
    expect(createCatalogueSearch()).toBeNull();
  });
});

describe('toBrandList', () => {
  it('keeps each brand once whatever its case, in its order', () => {
    expect(toBrandList(['MDA', 'TAP', 'mda', 'Tap'])).toEqual(['MDA', 'TAP']);
  });

  it('drops the values the API refuses', () => {
    expect(toBrandList(['', '  ', 42, null, TOO_LONG_VALUE, 'MDA'])).toEqual(['MDA']);
  });

  it('keeps as many brands as the API takes', () => {
    expect(toBrandList(MANY_BRANDS)).toEqual(MANY_BRANDS.slice(0, MAX_BRAND_COUNT));
  });

  it.each([undefined, null, 'MDA', {}])('gives no brand for %j', (brands) => {
    expect(toBrandList(brands)).toEqual([]);
  });
});

describe('parseCatalogueSearch', () => {
  it('reads every part of the query', () => {
    expect(parseCatalogueSearch('?q=Gx&in=brand&system=windows&category=Delay&brand=MDA&brand=TAP&favourites=only&sort=brand&page=3'))
      .toEqual({
        search: { field: 'brand', text: 'Gx' },
        system: 'windows',
        category: 'Delay',
        brands: ['MDA', 'TAP'],
        favouritesOnly: true,
        order: 'brand',
        page: 3
      });
  });

  it.each([undefined, null, '', '?', 42])('gives the empty query for %j', (search) => {
    expect(parseCatalogueSearch(search)).toEqual(EMPTY_QUERY);
  });

  it('reads a query string without its question mark', () => {
    expect(parseCatalogueSearch('category=Delay').category).toBe('Delay');
  });

  describe('its search', () => {
    it('searches the name without a field', () => {
      expect(parseCatalogueSearch('?q=Gx').search).toEqual({ field: 'name', text: 'Gx' });
    });

    it.each(['label', 'categories', 'price', ''])('searches the name for the unknown field %j', (field) => {
      expect(parseCatalogueSearch(`?q=Gx&in=${field}`).search).toEqual({ field: 'name', text: 'Gx' });
    });

    it.each(['', '%20%20'])('has no search for the blank text %j', (text) => {
      expect(parseCatalogueSearch(`?q=${text}&in=brand`).search).toBeNull();
    });

    it('keeps the first text of a repeated parameter', () => {
      expect(parseCatalogueSearch('?q=Gx&q=Echo').search.text).toBe('Gx');
    });

    it.each([
      ['a name search', '?name=Gx', { field: 'name', text: 'Gx' }],
      ['a label search', '?label=Gx', { field: 'name', text: 'Gx' }],
      ['a category search', '?categories=Delay', { field: 'category', text: 'Delay' }],
      ['the first of several searches', '?label=Echo&name=Gx', { field: 'name', text: 'Echo' }],
      ['a search after a blank one', '?name=&categories=Delay', { field: 'category', text: 'Delay' }]
    ])('reads %s of a former URL', (_case, search, expected) => {
      expect(parseCatalogueSearch(search).search).toEqual(expected);
    });

    it('prefers the search of the current URLs to the one of a former URL', () => {
      expect(parseCatalogueSearch('?name=Echo&q=Gx').search).toEqual({ field: 'name', text: 'Gx' });
    });

    it('reads the brand search of a former URL as a ticked brand', () => {
      expect(parseCatalogueSearch('?brand=MDA')).toEqual({ ...EMPTY_QUERY, brands: ['MDA'] });
    });
  });

  describe('its filters', () => {
    it('keeps the first usable category, without its spaces', () => {
      expect(parseCatalogueSearch(`?category=&category=${TOO_LONG_VALUE}&category=%20Delay%20&category=Reverb`).category)
        .toBe('Delay');
    });

    it('keeps each brand once, without its spaces', () => {
      expect(parseCatalogueSearch('?brand=%20MDA&brand=mda&brand=&brand=TAP').brands).toEqual(['MDA', 'TAP']);
    });

    it('keeps as many brands as the API takes', () => {
      const search = MANY_BRANDS.map(brand => `brand=${encodeURIComponent(brand)}`).join('&');

      expect(parseCatalogueSearch(`?${search}`).brands).toHaveLength(MAX_BRAND_COUNT);
    });

    it('decodes the values', () => {
      expect(parseCatalogueSearch('?category=C%2B%2B&brand=A%26B')).toMatchObject({ category: 'C++', brands: ['A&B'] });
    });
  });

  describe('its system', () => {
    it.each(['linux', 'windows', 'macos'])('reads the system %j', (system) => {
      expect(parseCatalogueSearch(`?system=${system}`)).toEqual({ ...EMPTY_QUERY, system });
    });

    it.each(['', 'beos', 'Windows', '%20linux', 'All'])('picks no system for the unknown one %j', (system) => {
      expect(parseCatalogueSearch(`?system=${system}`)).toEqual(EMPTY_QUERY);
    });

    it('keeps the other filters beside an unknown system', () => {
      expect(parseCatalogueSearch('?system=beos&category=Delay')).toEqual({ ...EMPTY_QUERY, category: 'Delay' });
    });

    it('reads the first known system of a repeated parameter', () => {
      expect(parseCatalogueSearch('?system=beos&system=macos&system=linux').system).toBe('macos');
    });
  });

  describe('its sort and page', () => {
    it.each(['label', 'label-desc', 'brand', 'category'])('reads the sort %j', (order) => {
      expect(parseCatalogueSearch(`?sort=${order}`).order).toBe(order);
    });

    it.each(['', 'price', 'LABEL'])('sorts by name for the unknown sort %j', (order) => {
      expect(parseCatalogueSearch(`?sort=${order}`).order).toBe('label');
    });

    it.each(['0', '-1', '2.5', 'abc', '', 'Infinity'])('shows the first page for the page %j', (page) => {
      expect(parseCatalogueSearch(`?page=${page}`).page).toBe(1);
    });
  });
});

describe('buildCatalogueSearch', () => {
  it('writes every part of the query, in a fixed order', () => {
    expect(buildCatalogueSearch({
      page: 3,
      order: 'brand',
      favouritesOnly: true,
      brands: ['MDA', 'TAP'],
      category: 'Delay',
      system: 'windows',
      search: { field: 'brand', text: 'Gx' }
    })).toBe('?q=Gx&in=brand&system=windows&category=Delay&brand=MDA&brand=TAP&favourites=only&sort=brand&page=3');
  });

  it.each([
    ['no query', undefined],
    ['the empty query', EMPTY_QUERY],
    ['a query that is not an object', 'q=Gx'],
    ['the defaults', {
      search: { field: 'name', text: '  ' }, category: '', brands: [], order: 'label', page: 1
    }]
  ])('gives an empty string for %s', (_case, query) => {
    expect(buildCatalogueSearch(query)).toBe('');
  });

  it('leaves out the field of a name search', () => {
    expect(buildCatalogueSearch({ search: { field: 'name', text: 'Gx' } })).toBe('?q=Gx');
  });

  it('encodes the values', () => {
    expect(buildCatalogueSearch({ search: { text: 'A&B=1' }, category: 'C++' })).toBe('?q=A%26B%3D1&category=C%2B%2B');
  });

  it.each([
    ['an unknown system', { system: 'beos' }],
    ['a system that is not a text', { system: ['linux'] }],
    ['an unknown sort', { order: 'price' }],
    ['a page that is not a page number', { page: 2.5 }],
    ['a page given as a text', { page: '2' }],
    ['brands that are not a list', { brands: 'MDA' }],
    ['a category that is not a text', { category: 42 }],
    ['favourites only given as a text', { favouritesOnly: 'true' }],
    ['the ids of the favourites, which the URL never holds', { favouriteIds: ['abgate'] }]
  ])('leaves out %s', (_case, query) => {
    expect(buildCatalogueSearch(query)).toBe('');
  });

  it('reads back as the same query', () => {
    const query = {
      search: { field: 'category', text: 'Delay' },
      system: 'macos',
      category: 'Reverb',
      brands: ['MDA'],
      favouritesOnly: true,
      order: 'label-desc',
      page: 2
    };

    expect(parseCatalogueSearch(buildCatalogueSearch(query))).toEqual(query);
  });
});

describe('toApiParams', () => {
  const apiEntries = query => [...toApiParams(query).entries()];

  it('searches the label with the text of a name search', () => {
    expect(apiEntries({ search: { field: 'name', text: 'Gx' } }))
      .toEqual([['filterby[name]', 'Gx'], ['filterby[label]', 'Gx']]);
  });

  it.each([
    ['brand', 'filterby[brand]'],
    ['category', 'filterby[categories]']
  ])('searches the %s in its field of the API', (field, apiField) => {
    expect(apiEntries({ search: { field, text: 'Gx' } })).toEqual([[apiField, 'Gx']]);
  });

  it('sends the filters and the sort', () => {
    expect(apiEntries({
      system: 'linux', category: 'Delay', brands: ['MDA', 'TAP'], order: 'category'
    })).toEqual([
      ['system', 'linux'], ['category', 'Delay'], ['brand', 'MDA'], ['brand', 'TAP'], ['orderby', 'category']
    ]);
  });

  it('sends neither the default sort nor the page', () => {
    expect(apiEntries({ order: 'label', page: 4 })).toEqual([]);
  });

  it('sends no unknown system, which would match no plugin', () => {
    expect(apiEntries({ system: 'beos' })).toEqual([]);
  });

  it('sends each favourite once, after the filters, when the query lists them only', () => {
    expect(apiEntries({
      brands: ['MDA'], favouritesOnly: true, favouriteIds: ['abgate', '', 'abgate', 'mda-ambience'], order: 'brand'
    })).toEqual([['brand', 'MDA'], ['id', 'abgate'], ['id', 'mda-ambience'], ['orderby', 'brand']]);
  });

  it.each([
    ['without favourites only', { favouriteIds: ['abgate'] }],
    ['with favourites only given as a text', { favouritesOnly: 'true', favouriteIds: ['abgate'] }]
  ])('sends no favourite %s', (_case, query) => {
    expect(apiEntries(query)).toEqual([]);
  });

  it.each([undefined, null, EMPTY_QUERY])('sends nothing for %j', (query) => {
    expect(apiEntries(query)).toEqual([]);
  });
});

describe('hasNoFavouriteToList', () => {
  it.each([
    ['no favourite', { favouritesOnly: true, favouriteIds: [] }],
    ['favourites that are not ids', { favouritesOnly: true, favouriteIds: ['', 7] }],
    ['favourites that are not a list', { favouritesOnly: true, favouriteIds: 'abgate' }],
    ['no favourites given', { favouritesOnly: true }]
  ])('is true for the favourites only with %s', (_case, query) => {
    expect(hasNoFavouriteToList(query)).toBe(true);
  });

  it.each([
    ['favourites only with a favourite', { favouritesOnly: true, favouriteIds: ['abgate'] }],
    ['no favourite without favourites only', { favouriteIds: [] }],
    ['no query', undefined]
  ])('is false for %s', (_case, query) => {
    expect(hasNoFavouriteToList(query)).toBe(false);
  });
});

describe('isNarrowedQuery', () => {
  it.each([
    ['a search', { search: { field: 'name', text: 'Gx' } }],
    ['a system', { system: 'windows' }],
    ['a category', { category: 'Delay' }],
    ['a brand', { brands: ['MDA'] }],
    ['the favourites only', { favouritesOnly: true }]
  ])('is true with %s', (_case, query) => {
    expect(isNarrowedQuery(query)).toBe(true);
  });

  it.each([
    ['no query', undefined],
    ['a sort and a page', { order: 'brand', page: 3 }],
    ['blank values', { search: { text: ' ' }, category: '', brands: [''] }],
    ['an unknown system', { system: 'beos' }]
  ])('is false with %s', (_case, query) => {
    expect(isNarrowedQuery(query)).toBe(false);
  });
});

describe('buildCatalogueLink', () => {
  it('links to the catalogue showing the query', () => {
    expect(buildCatalogueLink({ category: 'Delay' })).toEqual({ pathname: '/plugins', search: '?category=Delay' });
  });

  it('links to the whole catalogue without a query', () => {
    expect(buildCatalogueLink()).toEqual({ pathname: '/plugins', search: '' });
  });
});

describe('isValidPage', () => {
  it.each([
    [1, 1, true],
    [3, 5, true],
    [5, 5, true],
    [6, 5, false],
    [1, 0, false],
    [0, 5, false],
    [2.5, 5, false],
    ['2', 5, false]
  ])('tells whether page %j of %j pages exists: %j', (page, pageCount, expected) => {
    expect(isValidPage({ page, pageCount })).toBe(expected);
  });

  it('refuses a missing page', () => {
    expect(isValidPage()).toBe(false);
  });
});

describe('buildLastPageSearch', () => {
  it('sends a page past the count to the last page, keeping the query', () => {
    expect(buildLastPageSearch({ query: { brands: ['MDA'], order: 'brand', page: 9 }, pageCount: 3 }))
      .toBe('?brand=MDA&sort=brand&page=3');
  });

  it('sends an empty list to its first page', () => {
    expect(buildLastPageSearch({ query: { category: 'Delay', page: 3 }, pageCount: 0 })).toBe('?category=Delay');
  });

  it.each([
    ['a page that exists', { page: 3 }, 5],
    ['the last page', { page: 5 }, 5],
    ['the first page of an empty list', { page: 1 }, 0]
  ])('keeps %s', (_case, query, pageCount) => {
    expect(buildLastPageSearch({ query, pageCount })).toBeNull();
  });

  it.each([0, -3, 1.5, NaN, '9', null])('ignores the page %j', (page) => {
    expect(buildLastPageSearch({ query: { page }, pageCount: 3 })).toBeNull();
  });

  it.each([-1, 2.5, NaN, '3', null, undefined])('ignores the page count %j', (pageCount) => {
    expect(buildLastPageSearch({ query: { page: 9 }, pageCount })).toBeNull();
  });

  it('ignores missing parameters', () => {
    expect(buildLastPageSearch()).toBeNull();
  });
});
