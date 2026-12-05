// Constants
import { BOARD_SLICE_NAME, BOARD_STORAGE_KEY } from '../board/constants';
import { COMPARE_SLICE_NAME, COMPARE_STORAGE_KEY } from '../compare/constants';
import { FAVOURITES_SLICE_NAME, FAVOURITES_STORAGE_KEY } from '../favourites/constants';

/**
 * Slices that the browser keeps between visits: the key of their value in localStorage, and the
 * value of their state, which JSON writes. Each slice reads its value back when the store is
 * created.
 *
 * @type {ReadonlyArray<{ sliceName: string, storageKey: string, toStoredValue: (state: Object) => unknown }>}
 */
export const PERSISTED_SLICES = Object.freeze([
  { sliceName: FAVOURITES_SLICE_NAME, storageKey: FAVOURITES_STORAGE_KEY, toStoredValue: state => state.ids },
  { sliceName: COMPARE_SLICE_NAME, storageKey: COMPARE_STORAGE_KEY, toStoredValue: state => state.items },
  { sliceName: BOARD_SLICE_NAME, storageKey: BOARD_STORAGE_KEY, toStoredValue: state => state }
]);
