// Dependencies
import { createSlice } from '@reduxjs/toolkit';

// Constants
import { FAVOURITES_SLICE_NAME, FAVOURITES_STORAGE_KEY, MAX_FAVOURITE_COUNT } from './constants';

// Utils
import { toggleCappedItem } from '../../utils/capped-list';
import { isPluginId } from '../../utils/plugin-id';
import { readStoredList } from '../../utils/stored-list';

/**
 * State of the favourites: the ids of the plugins that the visitor keeps aside, the oldest first.
 * The browser keeps them between visits, and the account of a signed-in member too (see
 * `redux/member-sync`).
 *
 * @typedef {Object} FavouritesState
 * @property {string[]} ids - Ids of the favourite plugins, each once.
 */

/**
 * Reads the favourites that the browser keeps: none when the stored value is missing, corrupted
 * or too long.
 *
 * @returns {FavouritesState} The state of a new store.
 */
const readStoredFavourites = () => {
  const ids = readStoredList({ key: FAVOURITES_STORAGE_KEY, isItem: isPluginId, maxCount: MAX_FAVOURITE_COUNT });
  return { ids: [...new Set(ids)] };
};

const favouritesSlice = createSlice({
  name: FAVOURITES_SLICE_NAME,
  // Read when the store is created, so that the favourites show on the first render
  initialState: readStoredFavourites,
  reducers: {
    /**
     * Adds a plugin to the favourites, or removes it when it is one. A value that is not an id
     * changes nothing.
     */
    toggleFavourite: (state, action) => {
      if (!isPluginId(action.payload)) return;

      state.ids = toggleCappedItem({ items: state.ids, item: action.payload, maxCount: MAX_FAVOURITE_COUNT });
    },
    /**
     * Replaces the favourites with those of the account, each valid id once, the first
     * MAX_FAVOURITE_COUNT of them. A value that is not a list changes nothing.
     */
    replaceFavourites: (state, action) => {
      if (!Array.isArray(action.payload)) return;

      state.ids = [...new Set(action.payload.filter(isPluginId))].slice(0, MAX_FAVOURITE_COUNT);
    }
  }
});

/**
 * Reads the ids of the favourites.
 *
 * @param {Object} rootState - State of the store.
 * @returns {string[]} The ids, the oldest first.
 */
const selectFavouriteIds = rootState => rootState[FAVOURITES_SLICE_NAME].ids;

export const { replaceFavourites, toggleFavourite } = favouritesSlice.actions;
export { readStoredFavourites, selectFavouriteIds };
export default favouritesSlice.reducer;
