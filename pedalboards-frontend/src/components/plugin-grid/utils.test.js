// Constants
import { DEFAULT_PLACEHOLDER_COUNT, MAX_PLACEHOLDER_COUNT } from './constants';

// Utils
import { isInIdList, toPlaceholderCount } from './utils';

describe('toPlaceholderCount', () => {
  it.each([1, 4, 10, MAX_PLACEHOLDER_COUNT])('keeps the count %d', (count) => {
    expect(toPlaceholderCount(count)).toBe(count);
  });

  it.each([MAX_PLACEHOLDER_COUNT + 1, 500, Number.MAX_SAFE_INTEGER])(
    'caps the count %d at the largest page',
    (count) => {
      expect(toPlaceholderCount(count)).toBe(MAX_PLACEHOLDER_COUNT);
    }
  );

  it.each([
    ['missing', undefined],
    ['null', null],
    ['zero', 0],
    ['negative', -3],
    ['not whole', 2.5],
    ['not a number', NaN],
    ['infinite', Infinity],
    ['a text', '4'],
    ['a list', [4]]
  ])('gives the default count when the count is %s', (_case, count) => {
    expect(toPlaceholderCount(count)).toBe(DEFAULT_PLACEHOLDER_COUNT);
  });
});

describe('isInIdList', () => {
  it('finds an id of the list', () => {
    expect(isInIdList({ ids: ['abgate', 'mda-ambience'], id: 'mda-ambience' })).toBe(true);
  });

  it.each([
    ['an id that the list lacks', { ids: ['abgate'], id: 'mda-ambience' }],
    ['ids that are not a list', { ids: 'abgate', id: 'abgate' }],
    ['no ids', { id: 'abgate' }],
    ['no id', { ids: ['abgate'] }]
  ])('is false for %s', (_case, params) => {
    expect(isInIdList(params)).toBe(false);
  });
});
