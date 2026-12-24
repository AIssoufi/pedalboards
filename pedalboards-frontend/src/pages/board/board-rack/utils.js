// Constants
import { EMPTY_CATALOGUE_TEXT } from '../../../constants/catalogue';

// Utils
import { isNonBlankText } from '../../../utils/text';

/**
 * Builds the message of a rack that shows no plugin: the filter matches none, or the catalogue has
 * none yet.
 *
 * @param {string} text - Text of the filter.
 * @returns {string} Such as 'No plugin matches "reverb".'
 */
export const buildNoMatchText = (text) => {
  if (!isNonBlankText(text)) return EMPTY_CATALOGUE_TEXT;

  return `No plugin matches "${text.trim()}".`;
};

/**
 * Builds what the status region reads once the rack is filtered, so that screen readers hear how
 * many plugins are left.
 *
 * @param {Object} params
 * @param {string} params.text - Text of the filter.
 * @param {number} params.count - Number of plugins that match it.
 * @returns {string} Such as "3 plugins match", or nothing while the filter is blank.
 */
export const buildMatchStatus = ({ text, count }) => {
  if (!isNonBlankText(text)) return '';

  const matchCount = Number.isInteger(count) && count > 0 ? count : 0;
  return matchCount === 1 ? '1 plugin matches' : `${matchCount} plugins match`;
};
