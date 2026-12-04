// Utils
import { readStoredList, writeStoredList } from '.';

const KEY = 'pb-test-list';
const MAX_COUNT = 3;
const isText = item => typeof item === 'string';

/** Reads the test list from the local storage. */
const readList = params => readStoredList({
  key: KEY, isItem: isText, maxCount: MAX_COUNT, ...params
});

/** Storage of a browser that blocks it: each use throws. */
const blockedStorage = () => {
  throw new DOMException('The storage is blocked', 'SecurityError');
};

describe('readStoredList', () => {
  it('reads the list kept by writeStoredList', () => {
    writeStoredList({ key: KEY, items: ['abgate', 'mda-ambience'] });

    expect(readList()).toEqual(['abgate', 'mda-ambience']);
  });

  it('reads as many items as allowed', () => {
    window.localStorage.setItem(KEY, JSON.stringify(['a', 'b', 'c']));

    expect(readList()).toEqual(['a', 'b', 'c']);
  });

  it.each([
    ['a missing value', null],
    ['a value that is not JSON', '[abgate'],
    ['JSON that is not a list', '{"ids":["abgate"]}'],
    ['a number', '42'],
    ['the text null', 'null'],
    ['a list too long', JSON.stringify(['a', 'b', 'c', 'd'])],
    ['a list holding a bad item', JSON.stringify(['a', 7])]
  ])('reads %s as an empty list', (_case, value) => {
    if (value !== null) window.localStorage.setItem(KEY, value);

    expect(readList()).toEqual([]);
  });

  it('reads an empty list from a blocked storage', () => {
    expect(readList({ getStorage: blockedStorage })).toEqual([]);
  });
});

describe('writeStoredList', () => {
  it('keeps the list as JSON', () => {
    expect(writeStoredList({ key: KEY, items: ['abgate'] })).toBe(true);

    expect(window.localStorage.getItem(KEY)).toBe('["abgate"]');
  });

  it('tells that a blocked or full storage keeps nothing', () => {
    expect(writeStoredList({ key: KEY, items: ['abgate'], getStorage: blockedStorage })).toBe(false);
  });
});
