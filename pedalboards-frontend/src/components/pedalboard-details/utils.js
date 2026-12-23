// Constants
import {
  PARAGRAPH_BREAK_PATTERN,
  SCREENSHOT_HEIGHT_PROPERTY,
  SCREENSHOT_RATIO_PROPERTY,
  SOURCE_LINE_PATTERN
} from './constants';

// Utils
import { toImageDimension } from '../../utils/image-dimension';
import { isNonBlankText } from '../../utils/text';

/**
 * Splits the description of a plugin into its paragraphs, at each blank line, leaving out a
 * paragraph that only names its source (`source: http://...`), which may be an article rather than
 * the official page of the plugin.
 *
 * @param {unknown} description - Description of the plugin.
 * @returns {Array<string>} The paragraphs, trimmed, none of them blank.
 * @example
 * splitDescription('A filter.\n\nsource: http://quitte.de'); // ['A filter.']
 */
const splitDescription = (description) => {
  if (!isNonBlankText(description)) return [];

  return description
    .split(PARAGRAPH_BREAK_PATTERN)
    .map(paragraph => paragraph.trim())
    .filter(paragraph => paragraph !== '' && !SOURCE_LINE_PATTERN.test(paragraph));
};

/**
 * Tells whether a pedalboard count from the API is worth showing.
 *
 * @param {*} pedalboardCount - Number of pedalboards using the plugin.
 * @returns {boolean} True for a finite number above 0.
 * @example
 * hasPedalboards(3); // true
 * hasPedalboards(-1); // false
 */
const hasPedalboards = pedalboardCount => (
  typeof pedalboardCount === 'number' && Number.isFinite(pedalboardCount) && pedalboardCount > 0
);

/**
 * Size of the screenshot from the API, in pixels.
 *
 * @typedef {Object} ToScreenshotStyleParams
 * @property {*} [imageWidth] - Width of the screenshot.
 * @property {*} [imageHeight] - Height of the screenshot.
 */

/**
 * Gives the style that reserves the box of the screenshot before it loads: its height and its
 * ratio from the API, from which the style sheet sizes the box and scales it to fit the page.
 *
 * @param {ToScreenshotStyleParams} [params] - Size of the screenshot.
 * @returns {Object|undefined} The style holding the height and the ratio, or undefined unless both
 *   sizes are whole numbers of pixels above 0, so that the image keeps its own size once loaded.
 * @example
 * toScreenshotStyle({ imageWidth: 261, imageHeight: 430 });
 * // { '--screenshot-height': '430px', '--screenshot-ratio': '261 / 430' }
 * toScreenshotStyle({ imageWidth: 261 }); // undefined
 */
const toScreenshotStyle = ({ imageWidth, imageHeight } = {}) => {
  const width = toImageDimension(imageWidth);
  const height = toImageDimension(imageHeight);
  const isSizeKnown = width !== undefined && height !== undefined;

  if (!isSizeKnown) {
    return undefined;
  }

  return {
    [SCREENSHOT_HEIGHT_PROPERTY]: `${height}px`,
    [SCREENSHOT_RATIO_PROPERTY]: `${width} / ${height}`
  };
};

export { hasPedalboards, splitDescription, toScreenshotStyle };
