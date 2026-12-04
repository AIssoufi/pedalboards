// Constants
import { MAX_PLUGIN_ID_COUNT, MAX_PLUGIN_ID_LENGTH } from './constants';

// Utils
import { isNonBlankText } from '../text';

/**
 * Tells whether a value can be the id of a plugin: a text other than spaces, no longer than the
 * API takes.
 *
 * @param {unknown} value - Value read from the API or the storage of the browser.
 * @returns {boolean} True for such a text.
 * @example
 * isPluginId('mda-ambience'); // true
 * isPluginId(''); // false
 */
const isPluginId = value => isNonBlankText(value) && value.length <= MAX_PLUGIN_ID_LENGTH;

/**
 * Keeps the ids that the API takes in one list request, each once, up to MAX_PLUGIN_ID_COUNT.
 *
 * @param {unknown} ids - Ids to keep.
 * @returns {Array<string>} The ids, in their order, none when the value is not a list.
 * @example
 * toPluginIdList(['abgate', '', 'abgate', 'mda-ambience']); // ['abgate', 'mda-ambience']
 */
const toPluginIdList = (ids) => {
  if (!Array.isArray(ids)) return [];

  return [...new Set(ids.filter(isPluginId))].slice(0, MAX_PLUGIN_ID_COUNT);
};

export { isPluginId, toPluginIdList };
