// Constants
import { NO_RESULT_TITLE_START } from './constants';

/**
 * Gives the title of a search that finds no plugin, the search between curly quotes.
 *
 * @param {unknown} query - Searched text.
 * @returns {string} The title, with the trimmed search, or with empty quotes for anything other
 *   than a text.
 * @example
 * toNoResultTitle(' fuzz '); // 'No plugin matches “fuzz”'
 */
export const toNoResultTitle = query => {
  const searchedText = typeof query === 'string' ? query.trim() : '';

  return `${NO_RESULT_TITLE_START} “${searchedText}”`;
};
