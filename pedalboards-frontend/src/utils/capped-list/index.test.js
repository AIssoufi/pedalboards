// Utils
import { toggleCappedItem } from '.';

const getId = item => item.id;

describe('toggleCappedItem', () => {
  it('adds an item at the end of the list', () => {
    expect(toggleCappedItem({ items: ['a'], item: 'b', maxCount: 3 })).toEqual(['a', 'b']);
  });

  it('fills the list up to its limit', () => {
    expect(toggleCappedItem({ items: ['a', 'b'], item: 'c', maxCount: 3 })).toEqual(['a', 'b', 'c']);
  });

  it('drops the oldest item when the list is full', () => {
    expect(toggleCappedItem({ items: ['a', 'b', 'c'], item: 'd', maxCount: 3 })).toEqual(['b', 'c', 'd']);
  });

  it('drops the oldest items of a list longer than its limit', () => {
    expect(toggleCappedItem({ items: ['a', 'b', 'c', 'd'], item: 'e', maxCount: 2 })).toEqual(['d', 'e']);
  });

  it('removes an item that the list holds, wherever it is', () => {
    expect(toggleCappedItem({ items: ['a', 'b', 'c'], item: 'b', maxCount: 3 })).toEqual(['a', 'c']);
  });

  it('tells the items apart by their key', () => {
    const items = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }];

    expect(toggleCappedItem({
      items, item: { id: 'a', label: 'Renamed' }, maxCount: 4, getKey: getId
    })).toEqual([{ id: 'b', label: 'B' }]);
    expect(toggleCappedItem({
      items, item: { id: 'c', label: 'C' }, maxCount: 2, getKey: getId
    })).toEqual([{ id: 'b', label: 'B' }, { id: 'c', label: 'C' }]);
  });

  it('returns a new list, leaving the given one alone', () => {
    const items = ['a'];

    expect(toggleCappedItem({ items, item: 'b', maxCount: 3 })).not.toBe(items);
    expect(items).toEqual(['a']);
  });

  it.each([0, -1, 2.5, NaN, undefined])('adds nothing to a list whose limit is %j', (maxCount) => {
    expect(toggleCappedItem({ items: ['a'], item: 'b', maxCount })).toEqual(['a']);
  });

  it.each([undefined, null, 'ab'])('reads the items %j as an empty list', (items) => {
    expect(toggleCappedItem({ items, item: 'a', maxCount: 3 })).toEqual(['a']);
  });
});
