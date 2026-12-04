// Constants
import { MAX_COMPARE_LABEL_LENGTH } from './constants';

// Utils
import { isPluginId } from '../../utils/plugin-id';
import { isNonBlankText } from '../../utils/text';

/**
 * Plugin of the compare selection: its id, and its name as its card prints it, which the compare
 * tray lists without loading the plugin again.
 *
 * @typedef {Object} CompareItem
 * @property {string} id - Id of the plugin.
 * @property {string} label - Name of the plugin.
 */

/**
 * Tells whether a value is a plugin of the compare selection, as the store and the browser keep
 * it: an id and a name that is not blank.
 *
 * @param {unknown} value - Value of an action or of the storage of the browser.
 * @returns {boolean} True for such an item.
 * @example
 * isCompareItem({ id: 'abgate', label: 'abGate' }); // true
 * isCompareItem({ id: 'abgate' }); // false
 */
const isCompareItem = (value) => {
  const isObject = typeof value === 'object' && value !== null;
  if (!isObject) return false;

  const { id, label } = value;
  return isPluginId(id) && isNonBlankText(label) && label.length <= MAX_COMPARE_LABEL_LENGTH;
};

/**
 * Keeps the id and the name of a plugin of the selection, without other fields.
 *
 * @param {CompareItem} item - Plugin of the selection.
 * @returns {CompareItem} A new item.
 */
const toCompareItem = ({ id, label }) => ({ id, label });

/**
 * Keeps each plugin of a selection once, the first time it shows.
 *
 * @param {CompareItem[]} items - Plugins of the selection.
 * @returns {CompareItem[]} The plugins, each id once.
 */
const toDistinctItems = items => items.filter((item, index) => (
  items.findIndex(otherItem => otherItem.id === item.id) === index
));

/**
 * Gives the id of a plugin of the selection, which tells two of them apart.
 *
 * @param {CompareItem} item - Plugin of the selection.
 * @returns {string} Its id.
 */
const getCompareItemId = item => item.id;

export {
  getCompareItemId, isCompareItem, toCompareItem, toDistinctItems
};
