// Constants
import {
  COMBINING_MARK_PATTERN,
  DEFAULT_FILE_STEM,
  EXPORT_EXTENSION,
  EXPORT_INDENT,
  FILE_NAME_EDGE_PATTERN,
  FILE_NAME_SEPARATOR_PATTERN,
  MISSING_OWN_TEXT,
  MISSING_SHARED_TEXT
} from './constants';

// Utils
import { toShownBoardName } from '../../redux/board/utils';
import { toPluginCategories } from '../../utils/plugin-categories';
import { getPluginTitle } from '../../utils/plugin-title';
import { isNonBlankText } from '../../utils/text';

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

/**
 * Builds the sentence under the name of the board, which counts its pedals.
 *
 * @param {ChainSlot[]} slots - Pedals of the chain.
 * @returns {string} Such as "4 pedals in the chain, 1 bypassed".
 */
export const buildChainSummary = (slots) => {
  if (slots.length === 0) return 'No pedal in the chain yet';

  const bypassedCount = slots.filter(slot => !slot.isOn).length;
  const noun = slots.length === 1 ? 'pedal' : 'pedals';
  const state = bypassedCount > 0 ? `${bypassedCount} bypassed` : 'all active';
  return `${slots.length} ${noun} in the chain, ${state}`;
};

/**
 * Builds the note on the pedals whose plugin the API does not know: gone from the catalogue for
 * the board of the visitor, never in it for a shared link edited by hand.
 *
 * @param {Object} params
 * @param {number} params.count - Number of such pedals, above 0.
 * @param {boolean} params.isShared - Whether the page shows a shared link.
 * @returns {string} Such as "1 pedal of this link is not in the catalogue."
 */
export const buildMissingNote = ({ count, isShared }) => {
  const noun = count === 1 ? 'pedal' : 'pedals';
  const verb = count === 1 ? 'is' : 'are';
  const owner = isShared ? 'this link' : 'your board';
  return `${count} ${noun} of ${owner} ${verb} ${isShared ? MISSING_SHARED_TEXT : MISSING_OWN_TEXT}`;
};

/**
 * Builds the file name of the export of a board, from its name: lower case letters and digits,
 * joined by dashes.
 *
 * @param {unknown} name - Name of the board.
 * @returns {string} Such as "funky-wah-rig.json", or "pedalboard.json" for a name without letters.
 */
export const toBoardFileName = (name) => {
  const stem = toShownBoardName(name)
    .toLowerCase()
    .normalize('NFD')
    .replace(COMBINING_MARK_PATTERN, '')
    .replace(FILE_NAME_SEPARATOR_PATTERN, '-')
    .replace(FILE_NAME_EDGE_PATTERN, '');

  return `${stem || DEFAULT_FILE_STEM}${EXPORT_EXTENSION}`;
};

/**
 * Builds the JSON of the export of a board: its name and its chain in order, with the id and the
 * LV2 identifier of each plugin, and whether the pedal is on.
 *
 * @param {Object} params
 * @param {unknown} params.name - Name of the board.
 * @param {ChainSlot[]} params.slots - Pedals of the chain.
 * @returns {string} The JSON, indented.
 */
export const buildBoardExport = ({ name, slots }) => {
  const chain = slots.map(({ id, isOn, plugin }, index) => ({
    position: index + 1,
    plugin: id,
    ...(isNonBlankText(plugin?.uri) && { uri: plugin.uri.trim() }),
    enabled: isOn
  }));

  return JSON.stringify({ name: toShownBoardName(name), chain }, null, EXPORT_INDENT);
};

/**
 * Tells whether a plugin of the rack matches its filter, by its title, its brand or a category.
 *
 * @param {Object} params
 * @param {Object} params.plugin - Plugin of the rack.
 * @param {string} params.text - Text of the filter; a blank one matches every plugin.
 * @returns {boolean} True when the plugin matches.
 */
export const matchesRackFilter = ({ plugin, text }) => {
  if (!isNonBlankText(text)) return true;

  const searched = text.trim().toLowerCase();
  const fields = [getPluginTitle(plugin), plugin?.brand, ...toPluginCategories(plugin?.categories)];
  return fields.some(field => isNonBlankText(field) && field.toLowerCase().includes(searched));
};
