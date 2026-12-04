// Constants
import { COMPARE_LABEL, FAVOURITE_LABEL } from './constants';

// Utils
import { isNonBlankText } from '../../utils/text';

/**
 * Builds the name of the favourite button of a card, which stays the same whether the plugin is a
 * favourite or not: its pressed state tells which.
 *
 * @param {unknown} title - Title of the plugin.
 * @returns {string} Such as "Favourite abGate", or "Favourite" alone without a title.
 * @example
 * buildFavouriteButtonName('abGate'); // 'Favourite abGate'
 */
export const buildFavouriteButtonName = title => (
  isNonBlankText(title) ? `${FAVOURITE_LABEL} ${title.trim()}` : FAVOURITE_LABEL
);

/**
 * Builds the name of the "Compare" checkbox of a card, which screen readers meet once per card.
 *
 * @param {unknown} title - Title of the plugin.
 * @returns {string} Such as "Compare abGate", or "Compare" alone without a title.
 * @example
 * buildCompareCheckboxName('abGate'); // 'Compare abGate'
 */
export const buildCompareCheckboxName = title => (
  isNonBlankText(title) ? `${COMPARE_LABEL} ${title.trim()}` : COMPARE_LABEL
);
