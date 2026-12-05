// Utils
import { readStoredValue, writeStoredValue } from '.';

const KEY = 'pb-test-value';

/** Storage of a browser that blocks it: each use throws. */
const blockedStorage = () => {
  throw new DOMException('The storage is blocked', 'SecurityError');
};

/** Storage that is full: it reads, but refuses each new value. */
const fullStorage = () => ({
  getItem: () => null,
  setItem: () => {
    throw new DOMException('The quota is exceeded', 'QuotaExceededError');
  }
});

describe('readStoredValue', () => {
  it('reads the value kept by writeStoredValue', () => {
    const board = { name: 'Funky wah rig', pedals: [{ id: 'abgate', isOn: true }] };
    writeStoredValue({ key: KEY, value: board });

    expect(readStoredValue({ key: KEY })).toEqual(board);
  });

  it.each([
    ['a number', '42', 42],
    ['a text', '"abgate"', 'abgate'],
    ['a list', '["abgate"]', ['abgate']],
    ['the text null', 'null', null]
  ])('reads %s as it is, for the caller to check', (_case, stored, expected) => {
    window.localStorage.setItem(KEY, stored);

    expect(readStoredValue({ key: KEY })).toEqual(expected);
  });

  it.each([
    ['a missing value', null],
    ['a value that is not JSON', '{name'],
    ['an empty text', '']
  ])('reads %s as null', (_case, stored) => {
    if (stored !== null) window.localStorage.setItem(KEY, stored);

    expect(readStoredValue({ key: KEY })).toBeNull();
  });

  it('reads null when the storage is blocked', () => {
    expect(readStoredValue({ key: KEY, getStorage: blockedStorage })).toBeNull();
  });
});

describe('writeStoredValue', () => {
  it('writes the value as JSON and says so', () => {
    expect(writeStoredValue({ key: KEY, value: { name: 'Rig' } })).toBe(true);
    expect(window.localStorage.getItem(KEY)).toBe('{"name":"Rig"}');
  });

  it.each([
    ['blocked', blockedStorage],
    ['full', fullStorage]
  ])('says false without throwing when the storage is %s', (_case, getStorage) => {
    expect(writeStoredValue({ key: KEY, value: ['abgate'], getStorage })).toBe(false);
  });
});
