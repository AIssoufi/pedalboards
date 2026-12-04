// Utils
import { isNonBlankText } from '../text';

/**
 * Gives the categories of a plugin that a card shows as tags, or a column of the compare page as
 * a list.
 *
 * @param {unknown} categories - Categories of the plugin, as the API gives them.
 * @returns {Array<string>} The texts other than spaces, each once, in their order. Empty when
 *   the categories are not a list.
 * @example
 * toPluginCategories(['Delay', '', 'Delay', 42, 'Reverb']); // ['Delay', 'Reverb']
 * toPluginCategories(null); // []
 */
const toPluginCategories = (categories) => {
  if (!Array.isArray(categories)) return [];

  return [...new Set(categories.filter(isNonBlankText))];
};

export { toPluginCategories };
