// Constants
import { MAX_FACET_VALUE_LENGTH } from '../../utils/catalogue-query/constants';

// Utils
import { toFacetList, toFacets } from './utils';

describe('toFacetList', () => {
  it('keeps the name and the count of each facet, in their order', () => {
    expect(toFacetList([{ name: 'TAP', count: 3 }, { name: 'MDA', count: 12 }]))
      .toEqual([{ name: 'TAP', count: 3 }, { name: 'MDA', count: 12 }]);
  });

  it('keeps each name once whatever its case', () => {
    expect(toFacetList([{ name: 'MDA', count: 12 }, { name: 'mda', count: 1 }])).toEqual([{ name: 'MDA', count: 12 }]);
  });

  it('drops the facets without a name the API takes', () => {
    const facets = [
      null, 'MDA', 42, {}, { name: '' }, { name: '  ' }, { name: 7 }, { name: 'x'.repeat(MAX_FACET_VALUE_LENGTH + 1) },
      { name: 'TAP', count: 3 }
    ];

    expect(toFacetList(facets)).toEqual([{ name: 'TAP', count: 3 }]);
  });

  it.each([undefined, null, -1, 2.5, '3', NaN])('reads the count %j as 0', (count) => {
    expect(toFacetList([{ name: 'MDA', count }])).toEqual([{ name: 'MDA', count: 0 }]);
  });

  it.each([undefined, null, 'MDA', { name: 'MDA' }])('gives no facet for %j', (facets) => {
    expect(toFacetList(facets)).toEqual([]);
  });
});

describe('toFacets', () => {
  it('reads the brands and the categories of the answer', () => {
    const answer = {
      data: { brands: [{ name: 'MDA', count: 12 }], categories: [{ name: 'Delay', count: 4 }] }
    };

    expect(toFacets(answer)).toEqual({
      brands: [{ name: 'MDA', count: 12 }], categories: [{ name: 'Delay', count: 4 }]
    });
  });

  it.each([
    ['no answer', undefined],
    ['null', null],
    ['a text', 'error'],
    ['an answer without data', { msg: 'plugin facets' }],
    ['data without lists', { data: {} }],
    ['data of another type', { data: 'facets' }]
  ])('gives no facet for %s', (_case, answer) => {
    expect(toFacets(answer)).toEqual({ brands: [], categories: [] });
  });
});
