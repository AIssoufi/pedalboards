// Utils
import { countWords } from '../../utils/board-meta';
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

/**
 * Lists the pedals of a chain that have no line: neither their plugin nor its absence from the
 * catalogue is known.
 *
 * @param {Object} params
 * @param {Array<string>} params.ids - Ids of the pedals of the chain, bypassed ones included.
 * @param {Array<Object>} params.plugins - Plugins that the API gave, in any order.
 * @param {Array<string>} params.missingIds - Ids that the API does not know.
 * @returns {Array<string>} The ids of those pedals, each once, in the order of the chain.
 * @example
 * findAwaitedIds({ ids: ['wah', 'gone', 'gate'], plugins: [{ _id: 'wah' }], missingIds: ['gone'] });
 * // ['gate']
 */
export const findAwaitedIds = ({ ids, plugins, missingIds }) => {
  const answeredIds = new Set([...plugins.map(plugin => plugin._id), ...missingIds]);
  return [...new Set(ids)].filter(id => !answeredIds.has(id));
};

/**
 * Writes the sentence that says what a list leaves out: the pedal when it is alone and the page
 * knows its name, else how many there are.
 *
 * @param {Object} params
 * @param {Array<string>} params.ids - Ids of the pedals that failed to load, one at least.
 * @param {Record<string, string>} params.names - Names that the page knows, by id.
 * @returns {string} The sentence.
 * @example
 * buildIncompleteText({ ids: ['wah'], names: { wah: 'Wah' } });
 * // 'This list is not complete: Wah could not be loaded.'
 * buildIncompleteText({ ids: ['wah', 'gate'], names: { wah: 'Wah' } });
 * // 'This list is not complete: 2 pedals could not be loaded.'
 */
export const buildIncompleteText = ({ ids, names }) => {
  const [firstId] = ids;
  const isNamed = ids.length === 1 && isNonBlankText(names[firstId]);
  const subject = isNamed ? names[firstId].trim() : countWords({ count: ids.length, word: 'pedal' });
  return `This list is not complete: ${subject} could not be loaded.`;
};
