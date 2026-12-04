// Redux
import reducer, { readStoredFavourites, selectFavouriteIds, toggleFavourite } from './slice';

// Constants
import { FAVOURITES_SLICE_NAME, FAVOURITES_STORAGE_KEY, MAX_FAVOURITE_COUNT } from './constants';

/** Ids `plugin-0`, `plugin-1`... */
const createIds = count => Array.from({ length: count }, (_, index) => `plugin-${index}`);

const storeValue = value => window.localStorage.setItem(FAVOURITES_STORAGE_KEY, value);

describe('readStoredFavourites', () => {
  it('reads the ids that the browser keeps', () => {
    storeValue(JSON.stringify(['abgate', 'mda-ambience']));

    expect(readStoredFavourites()).toEqual({ ids: ['abgate', 'mda-ambience'] });
  });

  it('reads each id once', () => {
    storeValue(JSON.stringify(['abgate', 'abgate']));

    expect(readStoredFavourites()).toEqual({ ids: ['abgate'] });
  });

  it('reads as many favourites as allowed', () => {
    storeValue(JSON.stringify(createIds(MAX_FAVOURITE_COUNT)));

    expect(readStoredFavourites().ids).toHaveLength(MAX_FAVOURITE_COUNT);
  });

  it.each([
    ['a missing value', null],
    ['a corrupted value', '["abgate"'],
    ['a value too long', JSON.stringify(createIds(MAX_FAVOURITE_COUNT + 1))],
    ['a list holding a blank id', JSON.stringify(['abgate', ' '])],
    ['a list holding a number', JSON.stringify(['abgate', 7])],
    ['an object', JSON.stringify({ ids: ['abgate'] })]
  ])('starts with no favourite from %s', (_case, value) => {
    if (value !== null) storeValue(value);

    expect(readStoredFavourites()).toEqual({ ids: [] });
  });
});

describe('the favourites reducer', () => {
  it('starts with the favourites that the browser keeps', () => {
    storeValue(JSON.stringify(['abgate']));

    expect(reducer(undefined, { type: 'unknown' })).toEqual({ ids: ['abgate'] });
  });

  it('adds a plugin, then removes it', () => {
    const added = reducer({ ids: ['abgate'] }, toggleFavourite('mda-ambience'));

    expect(added.ids).toEqual(['abgate', 'mda-ambience']);
    expect(reducer(added, toggleFavourite('abgate')).ids).toEqual(['mda-ambience']);
  });

  it('drops the oldest favourite past the limit', () => {
    const state = reducer({ ids: createIds(MAX_FAVOURITE_COUNT) }, toggleFavourite('newest'));

    expect(state.ids).toHaveLength(MAX_FAVOURITE_COUNT);
    expect(state.ids[0]).toBe('plugin-1');
    expect(state.ids.at(-1)).toBe('newest');
  });

  it.each(['', '  ', 7, null, undefined, 'a'.repeat(101)])('changes nothing for the id %j', (id) => {
    const state = { ids: ['abgate'] };

    expect(reducer(state, toggleFavourite(id))).toEqual(state);
  });
});

describe('selectFavouriteIds', () => {
  it('reads the ids of the store', () => {
    expect(selectFavouriteIds({ [FAVOURITES_SLICE_NAME]: { ids: ['abgate'] } })).toEqual(['abgate']);
  });
});
