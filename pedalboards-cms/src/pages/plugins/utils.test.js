// Utils
import {
  readCount, readListQuery, readLoadedPage, readPageCount, readPageParameter, toFilterParams,
  toCountText, toListSearchParams, toListStatus
} from './utils';

describe('readCount', () => {
  it.each([0, 1, 50])('keeps the count %i', value => {
    expect(readCount(value)).toBe(value);
  });

  it.each([-1, 2.5, NaN, '50', null, undefined, {}])('gives 0 for %p', value => {
    expect(readCount(value)).toBe(0);
  });
});

describe('readPageCount', () => {
  it.each([0, 1, 3, 54])('keeps a count of %i pages', (numberPages) => {
    expect(readPageCount(numberPages)).toBe(numberPages);
  });

  it.each([
    ['a negative count', -1],
    ['a count that is not a whole number', 2.5],
    ['a count that is not a number', NaN],
    ['a count given as text', '3'],
    ['null', null],
    ['a missing count', undefined]
  ])('gives an unknown count for %s', (label, numberPages) => {
    expect(readPageCount(numberPages)).toBe(0);
  });
});

describe('readLoadedPage', () => {
  it.each([1, 2, 54])('keeps the loaded page %i', (loadedPage) => {
    expect(readLoadedPage({ loadedPage, page: 3 })).toBe(loadedPage);
  });

  it.each([
    ['the page before the first one', 0],
    ['a negative page', -1],
    ['a page that is not a whole number', 1.5],
    ['a page that is not a number', NaN],
    ['a page given as text', '2'],
    ['null', null],
    ['a missing page', undefined]
  ])('gives the page asked for instead of %s', (label, loadedPage) => {
    expect(readLoadedPage({ loadedPage, page: 3 })).toBe(3);
  });

  it('gives no page without parameters', () => {
    expect(readLoadedPage()).toBeUndefined();
  });
});


describe('readPageParameter', () => {
  it.each([['1', 1], ['3', 3], ['054', 54]])('reads the page %p', (value, page) => {
    expect(readPageParameter(value)).toBe(page);
  });

  it.each([
    ['the page before the first one', '0'],
    ['a negative page', '-1'],
    ['a page that is not a whole number', '2.5'],
    ['a page with spaces', ' 2'],
    ['a text', 'two'],
    ['an empty text', ''],
    ['a page past the safe integers', '9007199254740993'],
    ['null', null],
    ['a number', 2],
    ['a missing value', undefined]
  ])('gives the first page for %s', (label, value) => {
    expect(readPageParameter(value)).toBe(1);
  });
});

describe('readListQuery', () => {
  it('reads the search as typed and trimmed, and the page', () => {
    expect(readListQuery(new URLSearchParams('q=%20gate%20&page=2')))
      .toEqual({ text: ' gate ', query: 'gate', page: 2 });
  });

  it('gives no search on the first page without parameters', () => {
    expect(readListQuery(new URLSearchParams())).toEqual({ text: '', query: '', page: 1 });
  });

  it('gives the first page for a page that names none', () => {
    expect(readListQuery(new URLSearchParams('q=gate&page=last')))
      .toEqual({ text: 'gate', query: 'gate', page: 1 });
  });

  it.each([undefined, null, 'q=gate', {}])('gives no search on the first page for %p', value => {
    expect(readListQuery(value)).toEqual({ text: '', query: '', page: 1 });
  });
});

describe('toListSearchParams', () => {
  it('writes the search as typed, its spaces included, and the page', () => {
    expect(toListSearchParams({ text: 'gate ', page: 2 }).toString()).toBe('q=gate+&page=2');
  });

  it('leaves out a search of spaces and the first page', () => {
    expect(toListSearchParams({ text: '  ', page: 1 }).toString()).toBe('');
  });

  it.each([
    ['without parameters', undefined],
    ['for a search that is not a text', { text: 42, page: 0 }],
    ['for a page that is not a whole number', { text: '', page: 2.5 }]
  ])('writes nothing %s', (label, params) => {
    expect(toListSearchParams(params).toString()).toBe('');
  });
});

describe('toFilterParams', () => {
  it('searches the text in the title, the name, the brand and the id', () => {
    expect(toFilterParams(' gate ').toString()).toBe('label=gate&name=gate&brand=gate&id=gate');
  });

  it.each(['', '   ', undefined, null, 42])('sends no filter for %p', query => {
    expect(toFilterParams(query).toString()).toBe('');
  });
});

describe('toCountText', () => {
  it.each([
    [{ count: 50, query: '' }, '50 plugins'],
    [{ count: 1, query: '' }, '1 plugin'],
    [{ count: 0, query: '' }, '0 plugins'],
    [{ count: 3, query: 'gate' }, '3 results'],
    [{ count: 1, query: 'gate' }, '1 result'],
    [{ count: 0, query: 'fuzz' }, '0 results'],
    [{ count: 1250, query: '' }, '1,250 plugins']
  ])('gives %o as %p', (params, expected) => {
    expect(toCountText(params)).toBe(expected);
  });

  it.each([
    ['a search of spaces', { count: 2, query: '  ' }, '2 plugins'],
    ['a search that is not a text', { count: 2, query: 42 }, '2 plugins'],
    ['a count that is not a whole number', { count: '2', query: 'gate' }, '0 results']
  ])('reads %s safely', (label, params, expected) => {
    expect(toCountText(params)).toBe(expected);
  });

  it('counts no plugin without parameters', () => {
    expect(toCountText()).toBe('0 plugins');
  });
});

describe('toListStatus', () => {
  const LOADED = { hasLoaded: true, count: 50, query: '' };
  const LOADING = 'Loading the plugins…';

  it.each([
    ['the first page loads', { isLoading: true, hasLoaded: false, rowCount: 0 }, LOADING],
    ['a page loads after an error', { ...LOADED, isLoading: true, hasError: true, rowCount: 0 },
      LOADING],
    ['the next page loads beside the rows', { ...LOADED, isLoading: true, rowCount: 10 },
      '50 plugins'],
    ['a page loaded', { ...LOADED, rowCount: 10 }, '50 plugins'],
    ['a search found nothing', { hasLoaded: true, count: 0, query: 'fuzz', rowCount: 0 },
      '0 results'],
    ['the first page failed', { ...LOADED, hasError: true, rowCount: 0 }, ''],
    ['the next page failed beside the rows', { ...LOADED, hasError: true, rowCount: 10 },
      '50 plugins'],
    ['no answer came yet, and nothing loads', { hasLoaded: false, rowCount: 0 }, '']
  ])('tells the status when %s', (_case, params, expected) => {
    expect(toListStatus(params)).toBe(expected);
  });

  it.each([undefined, null, '10', -1, 2.5])('reads the row count %p as no rows', rowCount => {
    expect(toListStatus({ isLoading: true, rowCount })).toBe(LOADING);
  });

  it('tells nothing without parameters', () => {
    expect(toListStatus()).toBe('');
  });
});
