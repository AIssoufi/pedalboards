// Constants
import {
  ADD_TO_BOARD_TEXT, ADD_TO_MY_BOARD_TEXT, BOARD_BUTTON_VARIANTS, NAME_SEPARATOR, ON_BOARD_TEXT
} from './constants';

// Utils
import { isNonBlankText } from '../../utils/text';

/**
 * Picks the text of the button, which tells whether the plugin is on the board.
 *
 * @param {Object} params
 * @param {boolean} params.isOnBoard - Whether the plugin is on the board.
 * @param {string} params.variant - One of BOARD_BUTTON_VARIANTS.
 * @returns {string} Such as "Add to board" or "On your board".
 */
export const pickBoardButtonText = ({ isOnBoard, variant }) => {
  if (isOnBoard === true) return ON_BOARD_TEXT;

  return variant === BOARD_BUTTON_VARIANTS.SECONDARY ? ADD_TO_MY_BOARD_TEXT : ADD_TO_BOARD_TEXT;
};

/**
 * Builds the name of a button among others, such as on the cards of the catalogue: its text, which
 * the name starts with as a voice command would, then the title of its plugin.
 *
 * @param {Object} params
 * @param {string} params.text - Text of the button.
 * @param {string} [params.title] - Title of the plugin.
 * @returns {string | undefined} Such as "Add to board, AutoFilter", or nothing without a title,
 *   so that the text names the button.
 */
export const buildBoardButtonName = ({ text, title }) => {
  if (!isNonBlankText(title)) return undefined;

  return `${text}${NAME_SEPARATOR}${title.trim()}`;
};
