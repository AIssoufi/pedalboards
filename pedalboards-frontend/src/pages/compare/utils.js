// Constants
import { MAX_COMPARE_COUNT } from '../../redux/compare/constants';

/**
 * Builds the subtitle of the page, under its main heading.
 *
 * @param {number} count - Number of plugins side by side.
 * @returns {string} Such as "2 plugins side by side, up to 4".
 */
export const buildCompareSubtitle = (count) => {
  const noun = count === 1 ? 'plugin' : 'plugins';
  return `${count} ${noun} side by side, up to ${MAX_COMPARE_COUNT}`;
};
