// Constants
import {
  DEFAULT_BOARD_NAME, MAX_ACCOUNT_ID_LENGTH, MAX_BOARD_NAME_LENGTH, MAX_BOARD_PEDAL_COUNT
} from './constants';

// Utils
import { isPluginId } from '../../utils/plugin-id';
import { isNonBlankText } from '../../utils/text';

/**
 * Pedal of the chain: the id of its plugin, and whether it is on or bypassed.
 *
 * @typedef {Object} BoardPedal
 * @property {string} id - Id of the plugin.
 * @property {boolean} isOn - Whether the pedal is on: false when it is bypassed.
 */

/**
 * State of the pedalboard that the visitor builds: its name, as its field holds it, its chain,
 * from the guitar to the amp, and the pedalboard of the account that it was saved to or opened
 * from. The browser keeps it between visits.
 *
 * @typedef {Object} BoardState
 * @property {string} name - Name of the pedalboard, which may be blank while it is edited.
 * @property {BoardPedal[]} pedals - Pedals of the chain, in their order, each plugin once.
 * @property {string | null} accountId - Id of its copy in the account of the member, which saving
 *   it again changes; null for a board that only the browser keeps.
 */

/**
 * Tells whether a value is a pedal of the chain, as the store and the browser keep it.
 *
 * @param {unknown} value - Value of an action or of the storage of the browser.
 * @returns {boolean} True for an object with the id of a plugin and a boolean state.
 * @example
 * isBoardPedal({ id: 'abgate', isOn: true }); // true
 * isBoardPedal({ id: 'abgate' }); // false
 */
export const isBoardPedal = (value) => {
  const isObject = typeof value === 'object' && value !== null;
  return isObject && isPluginId(value.id) && typeof value.isOn === 'boolean';
};

/**
 * Keeps the pedals of a chain that the board can hold: valid pedals, each plugin once, the first
 * MAX_BOARD_PEDAL_COUNT of them, without other fields.
 *
 * @param {unknown} value - Pedals of the storage or of a shared link.
 * @returns {BoardPedal[]} The pedals, in their order; none when the value is not a list.
 * @example
 * toBoardPedals([{ id: 'abgate', isOn: true }, { id: 'abgate', isOn: false }, 7]);
 * // [{ id: 'abgate', isOn: true }]
 */
export const toBoardPedals = (value) => {
  if (!Array.isArray(value)) return [];

  const pedals = value.filter(isBoardPedal).map(({ id, isOn }) => ({ id, isOn }));
  const distinctPedals = pedals.filter((pedal, index) => pedals.findIndex(other => other.id === pedal.id) === index);
  return distinctPedals.slice(0, MAX_BOARD_PEDAL_COUNT);
};

/**
 * Keeps a name that the field of the pedalboard can hold, cut to MAX_BOARD_NAME_LENGTH.
 *
 * @param {unknown} value - Name typed or stored.
 * @returns {string | null} The name, spaces and all, or null when it is not a text.
 * @example
 * toBoardName('Funky wah rig'); // 'Funky wah rig'
 * toBoardName(42); // null
 */
export const toBoardName = value => (typeof value === 'string' ? value.slice(0, MAX_BOARD_NAME_LENGTH) : null);

/**
 * Keeps the id of a pedalboard of the account, as the browser keeps it.
 *
 * @param {unknown} value - Id stored or given.
 * @returns {string | null} The id, or null when it is not a text of 1 to MAX_ACCOUNT_ID_LENGTH
 *   characters.
 * @example
 * toAccountId('5f0c2b8e-4a1d-4c3e-9b7a-2d6f8e1c0a4b'); // the same id
 * toAccountId(''); // null
 */
export const toAccountId = (value) => {
  const isId = isNonBlankText(value) && value.length <= MAX_ACCOUNT_ID_LENGTH;
  return isId ? value : null;
};

/**
 * Reads a pedalboard as the browser, a shared link or the account gives it, which may be
 * anything: a missing or invalid name takes the default one, invalid pedals are left out, and a
 * board without the id of an account board is one that only the browser keeps.
 *
 * @param {unknown} value - Pedalboard to read, `{ name, pedals, accountId? }`.
 * @returns {BoardState} A valid pedalboard.
 * @example
 * toBoardState({ name: 'Rig', pedals: [{ id: 'abgate', isOn: false }] });
 * // { name: 'Rig', pedals: [{ id: 'abgate', isOn: false }], accountId: null }
 * toBoardState(null); // { name: 'My pedalboard', pedals: [], accountId: null }
 */
export const toBoardState = (value) => {
  const isObject = typeof value === 'object' && value !== null;
  return {
    name: (isObject ? toBoardName(value.name) : null) ?? DEFAULT_BOARD_NAME,
    pedals: isObject ? toBoardPedals(value.pedals) : [],
    accountId: isObject ? toAccountId(value.accountId) : null
  };
};

/**
 * Gives the name of the pedalboard as it is shown, in a toast, a file or a link: without the
 * spaces around it, and the default name when it is blank.
 *
 * @param {unknown} name - Name of the pedalboard.
 * @returns {string} The name to show.
 * @example
 * toShownBoardName('  Rig '); // 'Rig'
 * toShownBoardName(''); // 'My pedalboard'
 */
export const toShownBoardName = name => (isNonBlankText(name) ? name.trim() : DEFAULT_BOARD_NAME);
