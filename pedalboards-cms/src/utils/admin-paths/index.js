// Constants
import { PLUGINS_PATH } from './constants';

/**
 * Gives the address of the form that edits a plugin.
 *
 * @param {unknown} id - Id of the plugin.
 * @returns {string} The address, with the id encoded as one path step, or the list of the plugins
 * for an id that is not a text with a character other than a space.
 * @example
 * toEditPluginPath('mda-overdrive'); // '/plugins/mda-overdrive/edit'
 * toEditPluginPath(''); // '/plugins'
 */
export const toEditPluginPath = id => {
  const isPluginId = typeof id === 'string' && id.trim() !== '';
  if (!isPluginId) {
    return PLUGINS_PATH;
  }

  return `${PLUGINS_PATH}/${encodeURIComponent(id)}/edit`;
};
