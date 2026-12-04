// Constants
import { NAME_SEPARATOR, SELECTED_TEXT } from './constants';

// Utils
import { isNonBlankText } from '../../utils/text';

/**
 * Keeps the plugins of a selection that the tray can name: those with a name.
 *
 * @param {unknown} items - Plugins of the selection, as the store gives them.
 * @returns {Array<{ id: string, label: string }>} The plugins with a name, none when the value is
 *   not a list.
 */
export const toNamedItems = (items) => {
  if (!Array.isArray(items)) return [];

  return items.filter(item => typeof item === 'object' && item !== null && isNonBlankText(item.label));
};

/**
 * Builds the count of the tray.
 *
 * @param {number} count - Number of plugins of the selection.
 * @returns {string} Such as "2 selected".
 */
export const buildSelectedCount = count => `${count} ${SELECTED_TEXT}`;

/**
 * Lists the names of the plugins of the selection, in the order they were ticked.
 *
 * @param {Array<{ label: string }>} items - Plugins of the selection, each with a name.
 * @returns {string} Such as "abGate, Distortion".
 */
export const joinItemNames = items => items.map(item => item.label.trim()).join(NAME_SEPARATOR);
