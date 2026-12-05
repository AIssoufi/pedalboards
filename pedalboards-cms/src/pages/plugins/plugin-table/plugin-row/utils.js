// Constants
import { NEW_TAB_NOTE } from './constants';

// Utils
import { buildPluginPathname } from 'pedalboards-frontend/src/utils/plugin-pathname';
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

/**
 * Keeps a text other than spaces, trimmed.
 *
 * @param {unknown} value - Value to read.
 * @returns {string} The trimmed text, or an empty text for any other value.
 */
const toTrimmedText = value => (typeof value === 'string' ? value.trim() : '');

/**
 * Gives the accessible name of an action on a plugin of the list, so that each "Edit", "View" or
 * "Delete" tells which plugin it acts on. It starts with the visible text of the action.
 *
 * @param {Object} [params]
 * @param {string} [params.action=''] - Visible text of the action.
 * @param {unknown} [params.pluginName] - Title of the plugin.
 * @param {unknown} [params.destination] - Where the action leads, such as "on the site".
 * @param {boolean} [params.opensInNewTab=false] - Whether the action opens a new tab, which the
 *   name then says.
 * @returns {string} The action, the trimmed name and the destination, followed by NEW_TAB_NOTE
 *   for a new tab; the missing parts are left out with their space.
 * @example
 * toPluginActionLabel({ action: 'Edit', pluginName: 'Gate' }); // 'Edit Gate'
 * toPluginActionLabel({ action: 'Edit' }); // 'Edit'
 * toPluginActionLabel({
 *   action: 'View', pluginName: 'Gate', destination: 'on the site', opensInNewTab: true
 * }); // 'View Gate on the site (new tab)'
 */
export const toPluginActionLabel = ({
  action = '', pluginName, destination, opensInNewTab = false
} = {}) => {
  const newTabNote = opensInNewTab ? NEW_TAB_NOTE : '';

  // Leaves the missing parts out, so that no space stands for them
  return [action, toTrimmedText(pluginName), toTrimmedText(destination), newTabNote]
    .filter(Boolean)
    .join(' ');
};

/**
 * Picks the picture of a plugin for its row: its thumbnail, or else its screenshot.
 *
 * @param {unknown} plugin - Plugin as the API gives it.
 * @returns {string} The address of the picture, or an empty text when it has none.
 * @example
 * pickPictureUrl({ thumbnailUrl: '', screenshotUrl: 'https://cdn/gate.png' });
 * // 'https://cdn/gate.png'
 */
export const pickPictureUrl = plugin => (
  [plugin?.thumbnailUrl, plugin?.screenshotUrl].find(isNonBlankText) ?? ''
);

/**
 * Builds the address of the page of a plugin on the site.
 *
 * @param {Object} [params]
 * @param {unknown} [params.siteUrl] - Address of the site, without a trailing slash.
 * @param {unknown} [params.id] - Id of the plugin.
 * @returns {string} The address of its page, or of the list of the site for an id that names no
 *   plugin; a path alone without the address of the site.
 * @example
 * buildSitePluginUrl({ siteUrl: 'https://pedalboards.issoufi.fr', id: 'gate' });
 * // 'https://pedalboards.issoufi.fr/plugin/gate'
 */
export const buildSitePluginUrl = ({ siteUrl, id } = {}) => {
  const origin = typeof siteUrl === 'string' ? siteUrl : '';

  return `${origin}${buildPluginPathname(id)}`;
};
