// Constants
import { MAX_COMPARE_COUNT } from '../../redux/compare/constants';

/**
 * Plugins that the page already asked the API for, by id: the plugin, or null for an id that the
 * API does not know.
 *
 * @typedef {Record<string, Object | null>} KnownPlugins
 */

/**
 * Builds the subtitle of the page, under its main heading.
 *
 * @param {number} count - Number of plugins side by side.
 * @returns {string} Such as "2 plugins side by side, up to 4".
 */
export const buildCompareSubtitle = (count) => {
  const noun = count === 1 ? 'plugin' : 'plugins';
  return `${count} ${noun} side by side, up to ${MAX_COMPARE_COUNT}`;
};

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
 * @param {Array<string>} params.ids - Ids of the columns.
 * @param {KnownPlugins} params.known - Plugins already asked for.
 * @returns {Array<string>} The ids to ask for, in their order.
 */
export const findIdsToFetch = ({ ids, known }) => ids.filter(id => !Object.hasOwn(known, id));

/**
 * Gives the plugins of the columns, in the order of their ids, without the ids that the API does
 * not know or that it has not answered yet.
 *
 * @param {Object} params
 * @param {Array<string>} params.ids - Ids of the columns.
 * @param {KnownPlugins} params.known - Plugins already asked for.
 * @returns {Array<Object>} The plugins to show.
 */
export const pickKnownPlugins = ({ ids, known }) => ids.map(id => known[id]).filter(Boolean);

/**
 * Picks the element that takes the focus once a column is removed: the remove button now at its
 * place, else the one of the last column, else the fallback, such as the main heading, when no
 * column is left.
 *
 * @param {Object} params
 * @param {ArrayLike<HTMLElement>} [params.buttons] - Remove buttons left, in the order of their
 *   columns.
 * @param {number} params.index - Index of the column removed.
 * @param {HTMLElement | null} [params.fallback] - Element that takes the focus without a button.
 * @returns {HTMLElement | null} The element to focus.
 */
export const pickFocusAfterRemoval = ({ buttons = [], index, fallback = null }) => {
  const lastIndex = buttons.length - 1;
  return buttons[Math.min(index, lastIndex)] ?? fallback;
};
