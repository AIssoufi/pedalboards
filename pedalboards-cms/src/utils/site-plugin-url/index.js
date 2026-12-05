// Utils
import { buildPluginPathname } from 'pedalboards-frontend/src/utils/plugin-pathname';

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
