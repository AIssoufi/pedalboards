/**
 * Plugins that a page already asked the API for, by id: the plugin, or null for an id that the
 * API does not know.
 *
 * @typedef {Record<string, Object | null>} KnownPlugins
 */

/**
 * Reads an answer of the API for some ids: the plugin of each id, or null for an id that the
 * answer leaves out.
 *
 * @param {Object} params
 * @param {Array<string>} params.ids - Ids asked for.
 * @param {unknown} params.plugins - Plugins of the answer, in any order.
 * @returns {KnownPlugins} One entry per id asked for.
 * @example
 * toKnownPlugins({ ids: ['a', 'b'], plugins: [{ _id: 'b' }] }); // { a: null, b: { _id: 'b' } }
 */
export const toKnownPlugins = ({ ids, plugins }) => {
  const answered = Array.isArray(plugins) ? plugins : [];
  const findPlugin = id => answered.find(plugin => plugin?._id === id) ?? null;

  return Object.fromEntries(ids.map(id => [id, findPlugin(id)]));
};

/**
 * Lists the ids that the page has not asked the API for yet.
 *
 * @param {Object} params
 * @param {Array<string>} params.ids - Ids of the plugins to show.
 * @param {KnownPlugins} params.known - Plugins already asked for.
 * @returns {Array<string>} The ids to ask for, in their order.
 */
export const findIdsToFetch = ({ ids, known }) => ids.filter(id => !Object.hasOwn(known, id));

/**
 * Gives the plugins of the columns, in the order of their ids, without the ids that the API does
 * not know or that it has not answered yet.
 *
 * @param {Object} params
 * @param {Array<string>} params.ids - Ids of the plugins to show.
 * @param {KnownPlugins} params.known - Plugins already asked for.
 * @returns {Array<Object>} The plugins to show.
 */
export const pickKnownPlugins = ({ ids, known }) => ids.map(id => known[id]).filter(Boolean);

/**
 * Lists the ids that the API answered without a plugin, as it does for an id it does not know.
 *
 * @param {Object} params
 * @param {Array<string>} params.ids - Ids of the plugins to show.
 * @param {KnownPlugins} params.known - Plugins already asked for.
 * @returns {Array<string>} The unknown ids, in their order, without those still awaited.
 * @example
 * pickMissingIds({ ids: ['a', 'b', 'c'], known: { a: null, b: { _id: 'b' } } }); // ['a']
 */
export const pickMissingIds = ({ ids, known }) => ids.filter(id => known[id] === null);
