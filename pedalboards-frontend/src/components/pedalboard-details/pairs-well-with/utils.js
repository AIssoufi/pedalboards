// Constants
import { META_SEPARATOR, SEE_ALL_END, SEE_ALL_START } from './constants';

// Utils
import { isSameFacetValue } from '../../../utils/catalogue-query';
import { toPluginCategories } from '../../../utils/plugin-categories';
import { isNonBlankText } from '../../../utils/text';

/**
 * Builds the line under the title of a plugin that pairs well: its brand, then the category that
 * sets it apart from the plugin of the page, since both share the first one.
 *
 * @param {Object} params
 * @param {unknown} [params.brand] - Brand of the plugin.
 * @param {unknown} [params.categories] - Categories of the plugin.
 * @param {string} [params.sharedCategory] - Category of the plugin of the page.
 * @returns {string} The line, such as "TAP, Equaliser", empty when nothing is known.
 * @example
 * buildRelatedMeta({ brand: 'TAP', categories: ['Filter', 'Equaliser'], sharedCategory: 'Filter' });
 * // 'TAP, Equaliser'
 */
const buildRelatedMeta = ({ brand, categories, sharedCategory } = {}) => {
  const categoryList = toPluginCategories(categories);
  const ownCategory = categoryList.find(category => !isSameFacetValue({ first: category, second: sharedCategory }))
    ?? categoryList[0];

  return [brand, ownCategory].filter(isNonBlankText).map(text => text.trim()).join(META_SEPARATOR);
};

/**
 * Names the link to every plugin of a category.
 *
 * @param {string} category - Category of the plugin of the page.
 * @returns {string} The text, such as "See all Filter plugins".
 */
const buildSeeAllText = category => `${SEE_ALL_START} ${category.trim()} ${SEE_ALL_END}`;

/**
 * Picks the picture of a plugin that pairs well: its thumbnail, or else its screenshot.
 *
 * @param {Object} [plugin] - Plugin of the API.
 * @returns {string|undefined} The URL of the picture, or undefined when it has none.
 */
const pickRelatedPicture = plugin => [plugin?.thumbnailUrl, plugin?.screenshotUrl].find(isNonBlankText);

export { buildRelatedMeta, buildSeeAllText, pickRelatedPicture };
