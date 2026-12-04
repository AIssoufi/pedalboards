// Constants
import { UNNAMED_PLUGIN_TITLE } from './constants';

// Utils
import { isNonBlankText } from '../../utils/text';

/**
 * Gives the title of a plugin card: its label, else its name, else a generic title.
 *
 * @param {Object} [plugin]
 * @param {unknown} [plugin.label] - Label of the plugin, as the API gives it.
 * @param {unknown} [plugin.name] - Name of the plugin, as the API gives it.
 * @returns {string} The first of the two that is a text other than spaces, or
 *   UNNAMED_PLUGIN_TITLE.
 * @example
 * getCardTitle({ label: 'Gate', name: 'abGate' }); // 'Gate'
 * getCardTitle({ label: '  ', name: 'abGate' }); // 'abGate'
 * getCardTitle(); // 'Unnamed plugin'
 */
export const getCardTitle = ({ label, name } = {}) => [label, name].find(isNonBlankText)
  ?? UNNAMED_PLUGIN_TITLE;

/**
 * Gives the categories that a plugin card shows as tags.
 *
 * @param {unknown} categories - Categories of the plugin, as the API gives them.
 * @returns {Array<string>} The texts other than spaces, each once, in their order. Empty when
 *   the categories are not a list.
 * @example
 * getCardCategories(['Delay', '', 'Delay', 42, 'Reverb']); // ['Delay', 'Reverb']
 * getCardCategories(null); // []
 */
export const getCardCategories = (categories) => {
  if (!Array.isArray(categories)) return [];

  return [...new Set(categories.filter(isNonBlankText))];
};
