// Dependencies
import { createSelector, createSlice } from '@reduxjs/toolkit';

// Constants
import { COMPARE_SLICE_NAME, COMPARE_STORAGE_KEY, MAX_COMPARE_COUNT } from './constants';

// Utils
import { toggleCappedItem } from '../../utils/capped-list';
import { readStoredList } from '../../utils/stored-list';
import {
  getCompareItemId, isCompareItem, toCompareItem, toDistinctItems
} from './utils';

/**
 * State of the compare selection: the plugins that the visitor ticked to compare side by side,
 * the oldest first. There are no accounts, so the browser keeps them between visits.
 *
 * @typedef {Object} CompareState
 * @property {Array<import('./utils').CompareItem>} items - Plugins of the selection, each once.
 */

/**
 * Reads the compare selection that the browser keeps: none when the stored value is missing,
 * corrupted or too long.
 *
 * @returns {CompareState} The state of a new store.
 */
const readStoredCompare = () => {
  const items = readStoredList({ key: COMPARE_STORAGE_KEY, isItem: isCompareItem, maxCount: MAX_COMPARE_COUNT });
  return { items: toDistinctItems(items.map(toCompareItem)) };
};

const compareSlice = createSlice({
  name: COMPARE_SLICE_NAME,
  // Read when the store is created, so that the ticks and the tray show on the first render
  initialState: readStoredCompare,
  reducers: {
    /**
     * Adds a plugin to the selection, dropping the oldest one past MAX_COMPARE_COUNT, or removes
     * it when the selection holds it. A value that is not a plugin of the selection changes
     * nothing.
     */
    toggleCompare: (state, action) => {
      if (!isCompareItem(action.payload)) return;

      state.items = toggleCappedItem({
        items: state.items,
        item: toCompareItem(action.payload),
        maxCount: MAX_COMPARE_COUNT,
        getKey: getCompareItemId
      });
    },
    /**
     * Removes a plugin from the selection, by its id. An id that the selection lacks changes
     * nothing, so that removing a plugin of a shared link never adds it.
     */
    removeCompared: (state, action) => {
      state.items = state.items.filter(item => item.id !== action.payload);
    },
    /** Empties the selection. */
    clearCompare: (state) => {
      state.items = [];
    }
  }
});

/**
 * Reads the plugins of the compare selection.
 *
 * @param {Object} rootState - State of the store.
 * @returns {Array<import('./utils').CompareItem>} The plugins, the oldest first.
 */
const selectCompareItems = rootState => rootState[COMPARE_SLICE_NAME].items;

/**
 * Reads the ids of the plugins of the compare selection, the same list while the selection stays
 * the same.
 *
 * @param {Object} rootState - State of the store.
 * @returns {Array<string>} The ids, the oldest first.
 */
const selectComparedIds = createSelector([selectCompareItems], items => items.map(getCompareItemId));

export const { clearCompare, removeCompared, toggleCompare } = compareSlice.actions;
export { readStoredCompare, selectComparedIds, selectCompareItems };
export default compareSlice.reducer;
