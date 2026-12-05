// Utils
import { readCatalogueStats } from './utils';

const FACETS = {
  brands: [{ name: 'MDA', count: 9 }, { name: 'TAP', count: 3 }],
  categories: [{ name: 'Reverb', count: 4 }]
};

describe('readCatalogueStats', () => {
  it('counts the plugins, the brands and the categories', () => {
    expect(readCatalogueStats({ countAnswer: { data: 50 }, facetsAnswer: { data: FACETS } }))
      .toEqual({ pluginCount: 50, brandCount: 2, categoryCount: 1 });
  });

  it.each([
    ['answers without data', { countAnswer: {}, facetsAnswer: {} }],
    ['null answers', { countAnswer: null, facetsAnswer: null }],
    ['a count given as text and facets that are not lists',
      { countAnswer: { data: '50' }, facetsAnswer: { data: { brands: 'MDA', categories: 4 } } }],
    ['no answers', undefined]
  ])('gives 0 for each count with %s', (label, params) => {
    expect(readCatalogueStats(params)).toEqual({ pluginCount: 0, brandCount: 0, categoryCount: 0 });
  });
});
