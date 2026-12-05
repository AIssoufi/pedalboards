import { getMenuItems, getNextIndex, toInitials } from './utils';

const ADMIN_URL = 'https://admin.pedalboards.issoufi.fr/plugins';

describe('toInitials', () => {
  it.each([
    ['Léa Martin', 'LM'],
    ['Issoufi ADAM', 'IA'],
    ['  léa   de la Tour ', 'LD'],
    ['lea.martin', 'L'],
    ['élodie', 'É'],
    ['😀 Fan', '😀F']
  ])('gives the letters of %j', (name, initials) => {
    expect(toInitials(name)).toBe(initials);
  });

  it.each([undefined, null, '', '   ', 42])('gives a question mark for %j', (name) => {
    expect(toInitials(name)).toBe('?');
  });
});

describe('getMenuItems', () => {
  const idsOf = items => items.map(({ id }) => id);

  it('gives the owner the admin, with its address', () => {
    const items = getMenuItems({ role: 'owner', adminUrl: ADMIN_URL });

    expect(idsOf(items)).toEqual(['boards', 'favourites', 'admin']);
    expect(items.find(item => item.id === 'admin').href).toBe(ADMIN_URL);
  });

  it.each(['member', 'author', undefined, 'admin'])('gives the role %j the items of every member', (role) => {
    expect(idsOf(getMenuItems({ role, adminUrl: ADMIN_URL }))).toEqual(['boards', 'favourites']);
  });

  it.each([null, '', undefined])('leaves the admin out without its address (%j)', (adminUrl) => {
    expect(idsOf(getMenuItems({ role: 'owner', adminUrl }))).toEqual(['boards', 'favourites']);
  });

  it('gives the items of every member without parameters', () => {
    expect(idsOf(getMenuItems())).toEqual(['boards', 'favourites']);
  });

  it('opens My pedalboards, then the favourites in the catalogue', () => {
    expect(getMenuItems().map(item => item.to)).toEqual(['/me/boards', '/plugins?favourites=only']);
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
