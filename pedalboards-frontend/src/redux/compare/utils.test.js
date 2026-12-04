// Utils
import {
  getCompareItemId, isCompareItem, toCompareItem, toDistinctItems
} from './utils';

describe('isCompareItem', () => {
  it.each([
    { id: 'abgate', label: 'abGate' },
    { id: 'abgate', label: 'a'.repeat(200), brand: 'Antanas' }
  ])('reads %j as a plugin of the selection', (value) => {
    expect(isCompareItem(value)).toBe(true);
  });

  it.each([
    { id: 'abgate' },
    { label: 'abGate' },
    { id: '', label: 'abGate' },
    { id: 'abgate', label: '  ' },
    { id: 'abgate', label: 'a'.repeat(201) },
    { id: 7, label: 'abGate' },
    'abgate',
    null,
    undefined,
    ['abgate', 'abGate']
  ])('refuses %j', (value) => {
    expect(isCompareItem(value)).toBe(false);
  });
});

describe('toCompareItem', () => {
  it('keeps the id and the name only', () => {
    expect(toCompareItem({ id: 'abgate', label: 'abGate', brand: 'Antanas' })).toEqual({ id: 'abgate', label: 'abGate' });
  });
});

describe('toDistinctItems', () => {
  it('keeps each id once, the first time it shows', () => {
    const items = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'a', label: 'Other' }];

    expect(toDistinctItems(items)).toEqual([{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]);
  });

  it('keeps an empty list', () => {
    expect(toDistinctItems([])).toEqual([]);
  });
});

describe('getCompareItemId', () => {
  it('gives the id', () => {
    expect(getCompareItemId({ id: 'abgate', label: 'abGate' })).toBe('abgate');
  });
});
