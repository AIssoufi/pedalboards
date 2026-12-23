// Contrast of a text of the page, as WCAG 2.2 measures it, on the backgrounds really drawn under
// it, translucent ones included

// Constants
import {
  CHANNEL_MAX,
  COMPUTED_COLOR_PATTERN,
  CONTRAST_FLARE,
  LINEAR_CHANNEL,
  LUMINANCE_WEIGHTS,
  OPAQUE,
  PAGE_CANVAS_COLOR
} from './constants.mjs';

/**
 * Color split into its channels.
 *
 * @typedef {Object} Color
 * @property {number[]} channels - Red, green and blue, from 0 to 255.
 * @property {number} alpha - Opacity, from 0 to 1.
 */

/**
 * Colors of a text and of what is behind it, as `getComputedStyle` gives them.
 *
 * @typedef {Object} TextColors
 * @property {string} color - Color of the text.
 * @property {string[]} backgrounds - Background colors under the text, from its own element to the
 *   root of the page.
 */

/**
 * Reads a color that `getComputedStyle` gives.
 *
 * @param {unknown} text - Computed color, such as `rgb(12, 12, 14)` or `rgba(255, 178, 36, 0.08)`.
 * @returns {Color} The color.
 * @throws {TypeError} When the text is in another form, such as `color(srgb 1 0 0)`, so that a
 *   test never measures a color that it misread.
 */
const parseComputedColor = (text) => {
  const match = typeof text === 'string' ? text.match(COMPUTED_COLOR_PATTERN) : null;
  if (match === null) throw new TypeError(`Not a computed rgb color: ${text}`);

  const [, red, green, blue, alpha = OPAQUE] = match;

  return { channels: [red, green, blue].map(Number), alpha: Number(alpha) };
};

/**
 * Draws a color, translucent or not, over an opaque one.
 *
 * @param {Object} params
 * @param {Color} params.top - Color drawn.
 * @param {number[]} params.bottom - Channels of the opaque color under it.
 * @returns {number[]} The channels of the color seen.
 */
const drawOver = ({ top, bottom }) => top.channels.map((channel, index) => (
  channel * top.alpha + bottom[index] * (OPAQUE - top.alpha)
));

/**
 * Gives the relative luminance of an opaque color, from 0 for black to 1 for white.
 *
 * @param {number[]} channels - Red, green and blue, from 0 to 255.
 * @returns {number} Its luminance.
 */
const getLuminance = channels => channels
  .map(channel => channel / CHANNEL_MAX)
  .map(share => (share <= LINEAR_CHANNEL.MAX
    ? share / LINEAR_CHANNEL.DIVISOR
    : ((share + LINEAR_CHANNEL.OFFSET) / (OPAQUE + LINEAR_CHANNEL.OFFSET)) ** LINEAR_CHANNEL.EXPONENT))
  .reduce((luminance, light, index) => luminance + light * LUMINANCE_WEIGHTS[index], 0);

/**
 * Measures the contrast of a text with what is drawn under it.
 *
 * @param {TextColors} colors - Colors of the text and of the backgrounds under it.
 * @returns {number} The ratio, from 1 for a text that no one sees to 21 for black on white.
 * @throws {TypeError} When a color is not a computed rgb color.
 * @example
 * measureContrast({ color: 'rgb(0, 0, 0)', backgrounds: ['rgb(255, 255, 255)'] }); // 21
 */
const measureContrast = ({ color, backgrounds }) => {
  const background = backgrounds
    .map(parseComputedColor)
    .reduceRight((bottom, top) => drawOver({ top, bottom }), PAGE_CANVAS_COLOR);
  const text = drawOver({ top: parseComputedColor(color), bottom: background });
  const [darker, lighter] = [text, background].map(getLuminance).sort((first, second) => first - second);

  return (lighter + CONTRAST_FLARE) / (darker + CONTRAST_FLARE);
};

/**
 * Reads the colors of a text and of the backgrounds under it, once their transitions are over, run
 * in the browser. It reads the flat colors only: neither a background image nor an opacity.
 * Self-contained, since Playwright sends its source to the browser.
 *
 * @param {Element} element - Element that holds the text.
 * @returns {Promise<TextColors>} The colors.
 */
const readTextColors = async (element) => {
  const layers = [];
  for (let layer = element; layer !== null; layer = layer.parentElement) {
    layers.push(layer);
  }
  const animations = layers.flatMap(layer => layer.getAnimations());
  await Promise.allSettled(animations.map(({ finished }) => finished));

  return {
    color: getComputedStyle(element).color,
    backgrounds: layers.map(layer => getComputedStyle(layer).backgroundColor)
  };
};

export { measureContrast, parseComputedColor, readTextColors };
