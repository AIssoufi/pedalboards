// Constants
import { MAX_RELATED_COUNT, NOT_FOUND_STATUS } from './constants';

// Utils
import { isNonBlankText } from '../../utils/text';

/**
 * Tells whether the fetch of a plugin failed because the API knows no plugin of that id, so that
 * retrying cannot help, unlike a network error, an error of the server or a chunk that fails to
 * load.
 *
 * @param {*} error - Error that the fetch rejected with, such as a `RequestError`.
 * @returns {boolean} True when the error carries the 404 status, as a number.
 */
const isPluginNotFound = error => error?.status === NOT_FOUND_STATUS;

/**
 * Picks the plugins that pair well with the plugin of the page from a list of the API: the
 * others, up to MAX_RELATED_COUNT, in the order of the list.
 *
 * @param {Object} params
 * @param {unknown} params.plugins - Plugins that the API answered, such as those of a category.
 * @param {string} params.pluginId - Id of the plugin of the page, left out.
 * @returns {Array<Object>} The plugins with an id, other than the plugin of the page.
 * @example
 * pickRelatedPlugins({ plugins: [{ _id: 'a' }, { _id: 'b' }], pluginId: 'a' }); // [{ _id: 'b' }]
 */
const pickRelatedPlugins = ({ plugins, pluginId }) => {
  if (!Array.isArray(plugins)) return [];

  return plugins
    .filter(plugin => isNonBlankText(plugin?._id) && plugin._id !== pluginId)
    .slice(0, MAX_RELATED_COUNT);
};

export { isPluginNotFound, pickRelatedPlugins };
