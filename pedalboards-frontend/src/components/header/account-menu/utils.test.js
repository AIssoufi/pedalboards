import { getMenuItems, getNextIndex, toPendingCount } from './utils';

const ADMIN_ORIGIN = 'https://admin.pedalboards.issoufi.fr';

describe('getMenuItems', () => {
  const idsOf = items => items.map(({ id }) => id);

  it('gives the owner the admin and the review queue with its count, with their address', () => {
    const items = getMenuItems({ role: 'owner', adminOrigin: ADMIN_ORIGIN });

    expect(idsOf(items)).toEqual(['boards', 'favourites', 'admin', 'review', 'settings']);
    expect(items.find(item => item.id === 'admin').href).toBe('https://admin.pedalboards.issoufi.fr/plugins');
    expect(items.find(item => item.id === 'review')).toMatchObject({
      label: 'Review queue', href: 'https://admin.pedalboards.issoufi.fr/review', showsPendingCount: true
    });
    expect(items.filter(item => item.showsPendingCount).length).toBe(1);
  });

  it('gives an author their plugins in the author space of the admin', () => {
    const items = getMenuItems({ role: 'author', adminOrigin: ADMIN_ORIGIN });

    expect(idsOf(items)).toEqual(['boards', 'favourites', 'my-plugins', 'settings']);
    expect(items.find(item => item.id === 'my-plugins').href).toBe('https://admin.pedalboards.issoufi.fr/my-plugins');
  });

  it.each(['member', undefined, 'admin'])('gives the role %j the items of every member', (role) => {
    expect(idsOf(getMenuItems({ role, adminOrigin: ADMIN_ORIGIN }))).toEqual(['boards', 'favourites', 'settings']);
  });

  it.each([
    ['owner', null],
    ['owner', ''],
    ['author', undefined],
    ['author', '  ']
  ])('leaves the admin out of the menu of the %s without its address (%j)', (role, adminOrigin) => {
    expect(idsOf(getMenuItems({ role, adminOrigin }))).toEqual(['boards', 'favourites', 'settings']);
  });

  it('gives the items of every member without parameters', () => {
    expect(idsOf(getMenuItems())).toEqual(['boards', 'favourites', 'settings']);
  });

  it('opens My pedalboards, the favourites in the catalogue, then the account settings', () => {
    expect(getMenuItems().map(item => item.to)).toEqual(['/me/boards', '/plugins?favourites=only', '/me/settings']);
  });
});

describe('toPendingCount', () => {
  it.each([
    [{ pending: 3, approved: 12 }, 3],
    [{ pending: 1 }, 1],
    [{ pending: 0 }, 0],
    [{ pending: -2 }, 0],
    [{ pending: 2.5 }, 0],
    [{ pending: '3' }, 0],
    [{}, 0],
    [null, 0],
    [undefined, 0],
    ['3', 0]
  ])('reads %j as %j waiting', (counts, count) => {
    expect(toPendingCount(counts)).toBe(count);
  });
});

describe('getNextIndex', () => {
  it.each([
    [0, 'ArrowDown', 1],
    [2, 'ArrowDown', 0],
    [-1, 'ArrowDown', 0],
    [1, 'ArrowUp', 0],
    [0, 'ArrowUp', 2],
    [-1, 'ArrowUp', 2],
    [1, 'Home', 0],
    [0, 'End', 2],
    [7, 'ArrowDown', 0],
    [Number.NaN, 'ArrowUp', 2]
  ])('moves from %j with %s to %j among 3 items', (index, key, next) => {
    expect(getNextIndex({ index, count: 3, key })).toBe(next);
  });

  it.each(['Enter', 'a', 'Tab', undefined])('ignores the key %j', (key) => {
    expect(getNextIndex({ index: 0, count: 3, key })).toBeNull();
  });

  it.each([0, -2, undefined, 2.5])('moves nowhere among %j items', (count) => {
    expect(getNextIndex({ index: 0, count, key: 'ArrowDown' })).toBeNull();
  });
});
