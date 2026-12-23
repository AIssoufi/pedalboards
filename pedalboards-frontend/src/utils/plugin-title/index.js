// Constants
import { UNNAMED_PLUGIN_TITLE } from './constants';

// Utils
import { isNonBlankText } from '../text';

/**
 * Gives the title that a plugin has of its own: its label, else its name. For a place that shows
 * something else than the generic title when the plugin has neither, such as the text alternative
 * of its screenshot; anywhere else, use {@link getPluginTitle}.
 *
 * @param {Object} [plugin]
 * @param {unknown} [plugin.label] - Label of the plugin, as the API gives it.
 * @param {unknown} [plugin.name] - Name of the plugin, as the API gives it.
 * @returns {string} The first of the two that is a text other than spaces, or an empty text.
 * @example
 * getPluginOwnTitle({ label: '  ', name: 'abGate' }); // 'abGate'
 * getPluginOwnTitle({ label: '' }); // ''
 */
const getPluginOwnTitle = plugin => [plugin?.label, plugin?.name].find(isNonBlankText) ?? '';

/**
 * Gives the title that names a plugin on its page, on a card or in a column: its label, else its
 * name, else a generic title. The API sorts the plugins by the same title.
 *
 * @param {Object} [plugin]
 * @param {unknown} [plugin.label] - Label of the plugin, as the API gives it.
 * @param {unknown} [plugin.name] - Name of the plugin, as the API gives it.
 * @returns {string} The first of the two that is a text other than spaces, or
 *   UNNAMED_PLUGIN_TITLE.
 * @example
 * getPluginTitle({ label: 'Gate', name: 'abGate' }); // 'Gate'
 * getPluginTitle({ label: '  ', name: 'abGate' }); // 'abGate'
 * getPluginTitle(); // 'Unnamed plugin'
 */
const getPluginTitle = plugin => getPluginOwnTitle(plugin) || UNNAMED_PLUGIN_TITLE;

export { getPluginOwnTitle, getPluginTitle };
