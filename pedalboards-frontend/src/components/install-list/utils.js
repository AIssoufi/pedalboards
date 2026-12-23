// Utils
import { isNonBlankText } from '../../utils/text';

/**
 * Line of the list: a plugin to install, or a pedal whose plugin the catalogue does not have.
 *
 * @typedef {Object} InstallLineData
 * @property {string} id - Id of the plugin.
 * @property {Object | null} plugin - Plugin, as the API gives it, null when the catalogue does not
 *   have it.
 * @property {string | null} packageName - Name of the download that holds the plugin with others,
 *   null when the plugin comes alone, or when nobody has told it.
 * @property {number} packageCount - Number of plugins of the chain in that download, this one
 *   included.
 * @property {boolean} isPackageStart - Whether the line is the first one of its download.
 * @property {boolean} isPackageEnd - Whether the line is the last one of its download.
 */

/**
 * Lists what to install to play a chain: one line per plugin, in the order of the chain, where the
 * plugins of the same download follow the first of them. A pedal that the catalogue does not have
 * keeps its line, so that the list never looks complete without it. A pedal still awaited has none.
 *
 * @param {Object} params
 * @param {Array<string>} params.ids - Ids of the pedals of the chain, bypassed ones included.
 * @param {Array<Object>} params.plugins - Plugins that the API gave, in any order.
 * @param {Array<string>} params.missingIds - Ids that the API does not know.
 * @returns {Array<InstallLineData>} The lines, in the order to show.
 * @example
 * toInstallLines({ ids: ['wah', 'gate', 'delay'], plugins, missingIds: [] }).map(({ id }) => id);
 * // ['wah', 'delay', 'gate'] when the wah and the delay are in the same download
 */
export const toInstallLines = ({ ids, plugins, missingIds }) => {
  const pluginsById = new Map(plugins.map(plugin => [plugin._id, plugin]));
  const downloads = new Map();

  new Set(ids).forEach((id) => {
    const plugin = pluginsById.get(id) ?? null;
    const isAwaited = plugin === null && !missingIds.includes(id);
    if (isAwaited) return;

    const packageName = isNonBlankText(plugin?.package) ? plugin.package.trim() : null;
    const downloadKey = packageName === null ? `plugin:${id}` : `package:${packageName}`;
    downloads.set(downloadKey, [...(downloads.get(downloadKey) ?? []), { id, plugin, packageName }]);
  });

  return [...downloads.values()].flatMap(lines => lines.map((line, index) => ({
    ...line,
    packageCount: lines.length,
    isPackageStart: index === 0,
    isPackageEnd: index === lines.length - 1
  })));
};
