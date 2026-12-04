// Constants
import { MOVE_KEYS } from './constants';

/**
 * Option of a select menu.
 *
 * @typedef {Object} SelectMenuOption
 * @property {string} value - Value given to `onChange` when the option is picked.
 * @property {string} label - Text of the option in the menu.
 * @property {string} [hint] - Line under the label, such as an example.
 * @property {string} [triggerLabel] - Text of the trigger while the option is selected, the label
 *   when omitted.
 */

/**
 * Tells whether an option can be shown: an object with a text value and a non-blank label.
 *
 * @param {unknown} option - Option to check.
 * @returns {boolean} True for a usable option.
 */
const isUsableOption = option => (
  typeof option === 'object'
  && option !== null
  && typeof option.value === 'string'
  && typeof option.label === 'string'
  && option.label.trim() !== ''
);

/**
 * Keeps the options that can be shown, each value once, in their order.
 *
 * @param {unknown} options - Options given to the menu.
 * @returns {SelectMenuOption[]} The usable options, none when `options` is not a list.
 * @example
 * toOptionList([{ value: 'a', label: 'A' }, { value: 'a', label: 'Again' }, null]); // [{ value: 'a', label: 'A' }]
 */
export const toOptionList = (options) => {
  if (!Array.isArray(options)) return [];

  const seenValues = new Set();
  return options.filter((option) => {
    const isNew = isUsableOption(option) && !seenValues.has(option.value);
    if (isNew) seenValues.add(option.value);
    return isNew;
  });
};

/**
 * Gives the index of the selected option: the one of the value, or the first one when no option
 * has it, as a native select shows its first option.
 *
 * @param {Object} params
 * @param {SelectMenuOption[]} params.options - Options of the menu.
 * @param {unknown} params.value - Selected value.
 * @returns {number} The index, 0 when no option has the value.
 */
export const getSelectedIndex = ({ options, value }) => {
  const index = options.findIndex(option => option.value === value);
  return Math.max(index, 0);
};

/**
 * Gives the option that a key makes active: the next or previous one, which stop at the ends, or
 * the first or last one.
 *
 * @param {Object} params
 * @param {string} params.key - Key pressed, such as `ArrowDown`.
 * @param {number} params.activeIndex - Index of the active option.
 * @param {number} params.optionCount - Number of options.
 * @returns {number | null} The index, or null for a key that moves nothing or a menu without options.
 * @example
 * getMovedIndex({ key: 'ArrowDown', activeIndex: 2, optionCount: 3 }); // 2
 */
export const getMovedIndex = ({ key, activeIndex, optionCount }) => {
  const hasOptions = Number.isInteger(optionCount) && optionCount > 0;
  if (!hasOptions) return null;

  const lastIndex = optionCount - 1;
  const index = Number.isInteger(activeIndex) ? Math.min(Math.max(activeIndex, 0), lastIndex) : 0;
  switch (key) {
    case MOVE_KEYS.NEXT:
      return Math.min(index + 1, lastIndex);
    case MOVE_KEYS.PREVIOUS:
      return Math.max(index - 1, 0);
    case MOVE_KEYS.FIRST:
      return 0;
    case MOVE_KEYS.LAST:
      return lastIndex;
    default:
      return null;
  }
};

/**
 * Builds the name of a trigger without a visible label: its label, then the selected option.
 *
 * @param {Object} params
 * @param {string} [params.label] - Name of the choice, such as `Search in`.
 * @param {string} [params.selectedText] - Text of the trigger, such as `name`.
 * @returns {string | undefined} The name, such as `Search in name`, or undefined without a label.
 */
export const buildTriggerName = ({ label, selectedText }) => {
  const hasLabel = typeof label === 'string' && label.trim() !== '';
  if (!hasLabel) return undefined;
  return [label, selectedText].filter(Boolean).join(' ');
};
