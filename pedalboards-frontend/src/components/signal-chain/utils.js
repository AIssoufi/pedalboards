// Helpers of the signal chain, which the builder and the page of a public pedalboard draw.

/**
 * Pedal of the chain as the page shows it: its plugin, as the API gives it, and its state. While
 * its plugin loads, it is a place held for it.
 *
 * @typedef {Object} ChainSlot
 * @property {string} id - Id of the plugin.
 * @property {boolean} isOn - Whether the pedal is on: false when it is bypassed.
 * @property {Object | null} plugin - Plugin of the pedal, null while it loads.
 * @property {boolean} [isLoading=false] - Whether the plugin still loads.
 */

/** Digits of a position of the chain, such as 01. */
const POSITION_DIGITS = 2;

/**
 * Pairs the pedals of the chain with their plugins. A pedal whose plugin loads keeps its place in
 * the chain, without a plugin, and one whose plugin failed to load, or is unknown, is left out.
 *
 * @param {Object} params
 * @param {Array<import('../../redux/board/utils').BoardPedal>} params.pedals - Pedals of the chain.
 * @param {Array<Object>} params.plugins - Plugins that the API gave, in any order.
 * @param {Array<string>} [params.loadingIds=[]] - Ids of the plugins that load.
 * @returns {ChainSlot[]} The pedals to show, in the order of the chain.
 * @example
 * toChainSlots({ pedals: [{ id: 'wah', isOn: true }], plugins: [], loadingIds: ['wah'] });
 * // [{ id: 'wah', isOn: true, plugin: null, isLoading: true }]
 */
export const toChainSlots = ({ pedals, plugins, loadingIds = [] }) => {
  const pluginsById = new Map(plugins.map(plugin => [plugin._id, plugin]));

  return pedals
    .map(({ id, isOn }) => {
      const plugin = pluginsById.get(id) ?? null;
      const isLoading = plugin === null && loadingIds.includes(id);
      return { id, isOn, plugin, isLoading };
    })
    .filter(({ plugin, isLoading }) => plugin !== null || isLoading);
};

/**
 * Formats a place of the chain as the design numbers the pedals.
 *
 * @param {number} index - Index of the pedal, from 0.
 * @returns {string} Such as "01" for the first pedal.
 */
export const formatPosition = index => String(index + 1).padStart(POSITION_DIGITS, '0');
