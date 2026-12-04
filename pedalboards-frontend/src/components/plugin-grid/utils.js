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
