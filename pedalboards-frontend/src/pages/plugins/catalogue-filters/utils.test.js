// Utils
import {
  isSelectedValue, listFilterNames, toHeadingTag, toggleSelectedValue
} from './utils';

describe('isSelectedValue', () => {
  it.each([
    [['MDA', 'TAP'], 'TAP', true],
    [['mda'], 'MDA', true],
    [['MDA'], 'TAP', false],
    [[], 'MDA', false],
    [undefined, 'MDA', false],
    ['MDA', 'MDA', false]
  ])('finds %j among %j: %j', (selected, value, expected) => {
    expect(isSelectedValue({ selected, value })).toBe(expected);
  });
});

describe('listFilterNames', () => {
  it('lists the names of the facets in their order', () => {
    expect(listFilterNames({ facets: [{ name: 'TAP' }, { name: 'MDA' }], selected: [] })).toEqual(['TAP', 'MDA']);
  });

  it('adds the selected values that no facet holds, whatever their case', () => {
    expect(listFilterNames({ facets: [{ name: 'MDA' }], selected: ['mda', 'Acme'] })).toEqual(['MDA', 'Acme']);
  });

  it('drops the names the API refuses', () => {
    expect(listFilterNames({ facets: [null, { name: '' }, {}, { name: 'MDA' }], selected: ['  ', 42] }))
      .toEqual(['MDA']);
  });

  it.each([
    ['no facet nor selection', {}],
    ['values of another type', { facets: 'MDA', selected: 'MDA' }]
  ])('lists nothing for %s', (_case, params) => {
    expect(listFilterNames(params)).toEqual([]);
  });
});

describe('toggleSelectedValue', () => {
  it('ticks a value at the end', () => {
    expect(toggleSelectedValue({ selected: ['MDA'], value: 'TAP' })).toEqual(['MDA', 'TAP']);
  });

  it('unticks a value whatever its case', () => {
    expect(toggleSelectedValue({ selected: ['MDA', 'TAP'], value: 'mda' })).toEqual(['TAP']);
  });

  it.each([undefined, null, 'MDA'])('ticks the value when the selection is %j', (selected) => {
    expect(toggleSelectedValue({ selected, value: 'MDA' })).toEqual(['MDA']);
  });

  it('leaves the selection it was given untouched', () => {
    const selected = ['MDA'];

    toggleSelectedValue({ selected, value: 'TAP' });

    expect(selected).toEqual(['MDA']);
  });
});

describe('toHeadingTag', () => {
  it.each([[2, 'h2'], [3, 'h3'], [4, 'h4']])('gives the tag of level %j', (level, tag) => {
    expect(toHeadingTag(level)).toBe(tag);
  });

  it.each([undefined, 1, 5, '3', 2.5])('gives h2 for the level %j', (level) => {
    expect(toHeadingTag(level)).toBe('h2');
  });
});
