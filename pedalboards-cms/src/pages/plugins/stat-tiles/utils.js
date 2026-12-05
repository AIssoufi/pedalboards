// Constants
import { API_STATUS } from '../constants';

/** Each known state of the API */
const KNOWN_API_STATUSES = Object.values(API_STATUS);

/**
 * Reads the state of the API.
 *
 * @param {unknown} apiStatus - State given to the tiles.
 * @returns {string} The state, one of API_STATUS, or API_STATUS.CHECKING for any other value.
 * @example
 * readApiStatus('connected'); // 'connected'
 * readApiStatus('online'); // 'checking'
 */
export const readApiStatus = apiStatus => (
  KNOWN_API_STATUSES.includes(apiStatus) ? apiStatus : API_STATUS.CHECKING
);

/**
 * Formats a count of a tile, with the separators of thousands of English.
 *
 * @param {unknown} count - Count to show.
 * @returns {string} The count, or "0" for anything other than a whole number of zero or more.
 * @example
 * formatCount(1250); // '1,250'
 */
export const formatCount = count => {
  const isCount = Number.isInteger(count) && count >= 0;

  return (isCount ? count : 0).toLocaleString('en');
};
