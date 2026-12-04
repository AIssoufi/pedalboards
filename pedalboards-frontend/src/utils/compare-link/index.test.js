// Utils
import {
  buildComparePath, buildCompareSearch, parseCompareIds, toCompareIds
} from '.';

describe('toCompareIds', () => {
  it('keeps valid ids, each once, in their order, without spaces around them', () => {
    expect(toCompareIds(['rkr-distortion', ' abgate ', 'abgate', '', '  ', 42, null])).toEqual(['rkr-distortion', 'abgate']);
  });

  it('keeps the first 4 ids', () => {
    expect(toCompareIds(['a', 'b', 'c', 'd', 'e'])).toEqual(['a', 'b', 'c', 'd']);
  });

  it('drops an id longer than the API takes', () => {
    expect(toCompareIds(['x'.repeat(101), 'abgate'])).toEqual(['abgate']);
  });

  it.each([undefined, null, 'abgate', { 0: 'abgate' }])('keeps no id from %j', (ids) => {
    expect(toCompareIds(ids)).toEqual([]);
  });
});

describe('parseCompareIds', () => {
  it('reads the ids of the parameter, in their order', () => {
    expect(parseCompareIds('rkr-distortion,abgate')).toEqual(['rkr-distortion', 'abgate']);
  });

  it.each([
    ['repeated ids', 'abgate,abgate,mda-ambience', ['abgate', 'mda-ambience']],
    ['empty items', ',abgate,,mda-ambience,', ['abgate', 'mda-ambience']],
    ['spaces around the ids', ' abgate , mda-ambience ', ['abgate', 'mda-ambience']],
    ['more than 4 ids', 'a,b,c,d,e,f', ['a', 'b', 'c', 'd']],
    ['an empty value', '', []]
  ])('degrades %s', (_case, value, expected) => {
    expect(parseCompareIds(value)).toEqual(expected);
  });

  it('reads no id from a value too long to be a list of plugins', () => {
    expect(parseCompareIds(`abgate,${'x'.repeat(2000)}`)).toEqual([]);
  });

  it.each([null, undefined, 42, ['abgate']])('reads no id from %j', (value) => {
    expect(parseCompareIds(value)).toEqual([]);
  });
});

describe('buildCompareSearch', () => {
  it('joins the ids with readable commas', () => {
    expect(buildCompareSearch(['abgate', 'rkr-distortion'])).toBe('ids=abgate,rkr-distortion');
  });

  it('encodes the characters of an id that a query string would misread', () => {
    expect(buildCompareSearch(['a&b', 'c d'])).toBe('ids=a%26b,c%20d');
  });

  it('gives an empty parameter without a plugin', () => {
    expect(buildCompareSearch([])).toBe('ids=');
  });

  it('reads back as the same ids', () => {
    const ids = ['a&b', 'rkr-distortion'];
    const search = new URLSearchParams(buildCompareSearch(ids));

    expect(parseCompareIds(search.get('ids'))).toEqual(ids);
  });
});

describe('buildComparePath', () => {
  it('names the plugins in the address', () => {
    expect(buildComparePath(['abgate', 'mda-ambience'])).toBe('/compare?ids=abgate,mda-ambience');
  });

  it.each([[[]], [null], [['', '  ']]])('gives the bare page for %j', (ids) => {
    expect(buildComparePath(ids)).toBe('/compare');
  });
});
