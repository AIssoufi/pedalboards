// Constants
import { LOGO_MARK_BOX_SIDE, LOGO_MARK_DEFAULT_SIZE, LOGO_MARK_KNOB_BOTTOM } from './constants';

// Share of the mark under the bottom of its knob, which drops below the baseline of a text after it
const DROP_RATIO = (LOGO_MARK_BOX_SIDE - LOGO_MARK_KNOB_BOTTOM) / LOGO_MARK_BOX_SIDE;

/**
 * Side of the mark, in pixels: the given size when it is a positive finite number, the default one
 * otherwise.
 *
 * @param {unknown} [size] - Side asked for, in pixels.
 * @returns {number} The side to draw the mark at.
 */
const toMarkSize = size => {
  const isValidSize = typeof size === 'number' && Number.isFinite(size) && size > 0;
  return isValidSize ? size : LOGO_MARK_DEFAULT_SIZE;
};

/**
 * Vertical alignment of the mark in a line of text, which puts the baseline of the text after it
 * on the bottom of its knob: the mark drops below the baseline by its part under the knob.
 *
 * @param {unknown} [size] - Side of the mark, in pixels; the default one when it is not valid.
 * @returns {string} A CSS `vertical-align` length, such as `-8.75px` for a mark of 28 pixels.
 */
const getBaselineOffset = size => `${-toMarkSize(size) * DROP_RATIO}px`;

export {
  getBaselineOffset,
  toMarkSize
};
