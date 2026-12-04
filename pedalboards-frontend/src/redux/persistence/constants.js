// Constants
import { COMPARE_SLICE_NAME, COMPARE_STORAGE_KEY } from '../compare/constants';
import { FAVOURITES_SLICE_NAME, FAVOURITES_STORAGE_KEY } from '../favourites/constants';

/**
 * Slices that the browser keeps between visits: the key of their list in localStorage, and the
 * list of their state. Each slice reads its list back when the store is created.
 *
 * @type {ReadonlyArray<{ sliceName: string, storageKey: string, toList: (state: Object) => unknown[] }>}
 */
export const PERSISTED_SLICES = Object.freeze([
  { sliceName: FAVOURITES_SLICE_NAME, storageKey: FAVOURITES_STORAGE_KEY, toList: state => state.ids },
  { sliceName: COMPARE_SLICE_NAME, storageKey: COMPARE_STORAGE_KEY, toList: state => state.items }
]);
