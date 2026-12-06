// Constants
import { COPIED_TEXT, COPY_BOARD_TEXT, COPYING_TEXT } from './constants';

/**
 * Gives the text of the button that copies the board to the account.
 *
 * @param {Object} params
 * @param {boolean} params.isCopying - Whether a copy runs.
 * @param {boolean} params.isCopied - Whether the board was copied.
 * @returns {string} "Copying…" during a copy, then "Copied", else "Copy to my pedalboards".
 */
export const getCopyBoardText = ({ isCopying, isCopied }) => {
  if (isCopying) return COPYING_TEXT;
  return isCopied ? COPIED_TEXT : COPY_BOARD_TEXT;
};
