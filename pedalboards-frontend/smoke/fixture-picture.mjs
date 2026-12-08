// Pictures that the smoke test gives the built frontend in place of the screenshots of the MOD
// Devices API: a plain rectangle of the size of the real picture, so that the layout gets the
// same width as on the live site, a wide pedal included

// Constants
import { DEFAULT_PICTURE_SIZE, PICTURE_FILL } from './constants.mjs';

/**
 * @typedef {Object} PicturedPlugin
 * @property {string} [screenshotUrl] - URL of the screenshot of the pedal.
 * @property {string} [thumbnailUrl] - URL of a smaller picture of the pedal.
 * @property {number} [imageWidth] - Width of the screenshot, in pixels.
 * @property {number} [imageHeight] - Height of the screenshot, in pixels.
 */

/**
 * @typedef {Object} PictureSize
 * @property {number} width - Width of the picture, in pixels.
 * @property {number} height - Height of the picture, in pixels.
 */

/**
 * Tells whether a value is a size of a picture: a whole number of pixels above zero.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether it is a positive integer.
 */
const isPictureDimension = value => Number.isInteger(value) && value > 0;

/**
 * Gives the size of the picture of a URL: the size of the screenshot of the plugin that names it
 * as its screenshot or its thumbnail, whose shape is the same, or a default size.
 *
 * @param {Object} params
 * @param {string} params.url - URL of the picture.
 * @param {PicturedPlugin[]} [params.plugins] - Fixture plugins.
 * @returns {PictureSize} The size of the picture.
 * @example
 * findPictureSize({ url: plugin.thumbnailUrl, plugins: [plugin] }); // { width: 985, height: 161 }
 */
const findPictureSize = ({ url, plugins }) => {
  const fixturePlugins = Array.isArray(plugins) ? plugins : [];
  const isPictureOf = ({ screenshotUrl, thumbnailUrl }) => typeof url === 'string'
    && [screenshotUrl, thumbnailUrl].includes(url);
  const plugin = fixturePlugins.find(isPictureOf);
  const hasSize = isPictureDimension(plugin?.imageWidth) && isPictureDimension(plugin?.imageHeight);

  return hasSize ? { width: plugin.imageWidth, height: plugin.imageHeight } : DEFAULT_PICTURE_SIZE;
};

/**
 * Draws the picture of a URL as an SVG rectangle of the size that `findPictureSize` gives.
 *
 * @param {Object} params
 * @param {string} params.url - URL of the picture.
 * @param {PicturedPlugin[]} [params.plugins] - Fixture plugins.
 * @returns {string} The SVG document.
 */
const drawPicture = ({ url, plugins }) => {
  const { width, height } = findPictureSize({ url, plugins });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`
    + `<rect width="${width}" height="${height}" fill="${PICTURE_FILL}"/></svg>`;
};

export { drawPicture, findPictureSize };
