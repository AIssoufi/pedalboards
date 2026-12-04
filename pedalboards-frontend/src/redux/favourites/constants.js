// Constants
import { MAX_PLUGIN_ID_COUNT } from '../../utils/plugin-id/constants';

/** Name of the slice of the favourites in the store. */
export const FAVOURITES_SLICE_NAME = 'favourites';

/** Key of localStorage that keeps the ids of the favourites between visits. */
export const FAVOURITES_STORAGE_KEY = 'pb-favourites';

/**
 * Most favourites: as many ids as one list request of the API takes, so that "Favourites only"
 * lists them all. A favourite past it drops the oldest one.
 */
export const MAX_FAVOURITE_COUNT = MAX_PLUGIN_ID_COUNT;
