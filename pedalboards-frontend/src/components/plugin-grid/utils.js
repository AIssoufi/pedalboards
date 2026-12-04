// Constants
import { DEFAULT_PLACEHOLDER_COUNT, MAX_PLACEHOLDER_COUNT } from './constants';

/**
 * Gives the number of placeholder cards of a loading grid.
 *
 * @param {unknown} count - Number asked for, such as the size of a page.
 * @returns {number} The number, from 1 to MAX_PLACEHOLDER_COUNT, or DEFAULT_PLACEHOLDER_COUNT when
 *   it is not a whole number above 0.
 * @example
 * toPlaceholderCount(10); // 10
 * toPlaceholderCount(0); // 10
 * toPlaceholderCount(500); // 100
 */
export const toPlaceholderCount = (count) => {
  const isCount = Number.isInteger(count) && count > 0;
  return isCount ? Math.min(count, MAX_PLACEHOLDER_COUNT) : DEFAULT_PLACEHOLDER_COUNT;
};

/**
 * Tells whether a list of ids holds an id, such as the favourites the id of a card.
 *
 * @param {Object} params
 * @param {unknown} params.ids - Ids, as the page gives them.
 * @param {unknown} params.id - Id of a plugin.
 * @returns {boolean} True when the ids are a list that holds the id.
 * @example
 * isInIdList({ ids: ['abgate'], id: 'abgate' }); // true
 */
export const isInIdList = ({ ids, id }) => Array.isArray(ids) && ids.includes(id);
