// Constants
import { UNNAMED_PLUGIN_TITLE } from './constants';

// Utils
import { isNonBlankText } from '../text';

/**
 * Gives the title that names a plugin on a card or in a column: its label, else its name, else a
 * generic title.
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
const getPluginTitle = plugin => [plugin?.label, plugin?.name].find(isNonBlankText)
  ?? UNNAMED_PLUGIN_TITLE;

export { getPluginTitle };
