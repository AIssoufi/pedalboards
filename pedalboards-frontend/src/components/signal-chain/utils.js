// Helpers of the signal chain, which the builder and the page of a public pedalboard draw.

/**
 * Pedal of the chain as the page shows it: its plugin, as the API gives it, and its state.
 *
 * @typedef {Object} ChainSlot
 * @property {string} id - Id of the plugin.
 * @property {boolean} isOn - Whether the pedal is on: false when it is bypassed.
 * @property {Object} plugin - Plugin of the pedal.
 */

/** Digits of a position of the chain, such as 01. */
const POSITION_DIGITS = 2;

/**
 * Pairs the pedals of the chain with their plugins, leaving out those whose plugin the API has not
 * given: still loading, or unknown.
 *
 * @param {Object} params
 * @param {Array<import('../../redux/board/utils').BoardPedal>} params.pedals - Pedals of the chain.
 * @param {Array<Object>} params.plugins - Plugins that the API gave, in any order.
 * @returns {ChainSlot[]} The pedals to show, in the order of the chain.
 */
export const toChainSlots = ({ pedals, plugins }) => {
  const pluginsById = new Map(plugins.map(plugin => [plugin._id, plugin]));

  return pedals
    .filter(({ id }) => pluginsById.has(id))
    .map(({ id, isOn }) => ({ id, isOn, plugin: pluginsById.get(id) }));
};

/**
 * Formats a place of the chain as the design numbers the pedals.
 *
 * @param {number} index - Index of the pedal, from 0.
 * @returns {string} Such as "01" for the first pedal.
 */
export const formatPosition = index => String(index + 1).padStart(POSITION_DIGITS, '0');
