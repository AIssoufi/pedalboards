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
 * Builds the sentence under the name of the board, which counts the pedals that it holds, whether
 * their plugins are loaded or not.
 *
 * @param {Array<import('../../redux/board/utils').BoardPedal>} pedals - Pedals of the board.
 * @returns {string} Such as "4 pedals in the chain, 1 bypassed".
 */
export const buildChainSummary = (pedals) => {
  if (pedals.length === 0) return 'No pedal in the chain yet';

  const bypassedCount = pedals.filter(pedal => !pedal.isOn).length;
  const noun = pedals.length === 1 ? 'pedal' : 'pedals';
  const state = bypassedCount > 0 ? `${bypassedCount} bypassed` : 'all active';
  return `${pedals.length} ${noun} in the chain, ${state}`;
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
 * @param {import('../../components/signal-chain/utils').ChainSlot[]} params.slots - Pedals of the chain.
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
