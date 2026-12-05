// Constants
import { MAX_PLUGIN_ID_COUNT } from '../../utils/plugin-id/constants';

/** Name of the slice of the pedalboard in the store. */
export const BOARD_SLICE_NAME = 'board';

/** Key of localStorage that keeps the pedalboard between visits. */
export const BOARD_STORAGE_KEY = 'pb-board';

/**
 * Most pedals of the chain: as many ids as one list request of the API takes, so that the page
 * loads them all at once. A pedal past it is not added.
 */
export const MAX_BOARD_PEDAL_COUNT = MAX_PLUGIN_ID_COUNT;

/** Longest name of the pedalboard. */
export const MAX_BOARD_NAME_LENGTH = 60;

/** Name of a new pedalboard, and of one whose name is blank wherever it is shown. */
export const DEFAULT_BOARD_NAME = 'My pedalboard';

/** Longest id of a pedalboard of the account that the browser keeps, which the API draws as a UUID. */
export const MAX_ACCOUNT_ID_LENGTH = 100;
