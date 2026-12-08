// Pictures that the smoke test gives the built frontend in place of the screenshots of the MOD
// Devices API and of their resized copies: a plain rectangle of the size of the real picture, so
// that the layout gets the same width as on the live site, a wide pedal included

// Constants
import { DEFAULT_PICTURE_SIZE, PICTURE_FILL } from './constants.mjs';

/**
 * @typedef {Object} PicturedPlugin
 * @property {string} [screenshotUrl] - URL of the screenshot of the pedal.
 * @property {Array<{ url: string, width: number }>} [screenshotCopies] - Resized copies of the
 *   screenshot, as the API gives them.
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
 * Lists the copies of the screenshot of a plugin.
 *
 * @param {PicturedPlugin} [plugin] - Fixture plugin.
 * @returns {Array<{ url: string, width: number }>} Its copies, none when it lists none.
 */
const listCopies = plugin => (Array.isArray(plugin?.screenshotCopies) ? plugin.screenshotCopies : []);

/**
 * Lists the URLs of the pictures of the fixture plugins: their screenshots, the copies of their
 * screenshots and their thumbnails.
 *
 * @param {PicturedPlugin[]} [plugins] - Fixture plugins.
 * @returns {string[]} The URLs.
 * @example
 * listPictureUrls([plugin]); // [plugin.screenshotUrl, plugin.thumbnailUrl, ...copy URLs]
 */
const listPictureUrls = (plugins) => {
  const fixturePlugins = Array.isArray(plugins) ? plugins : [];

  return fixturePlugins.flatMap(plugin => [
    plugin?.screenshotUrl,
    plugin?.thumbnailUrl,
    ...listCopies(plugin).map(copy => copy?.url)
  ]).filter(url => typeof url === 'string');
};

/**
 * Gives the size of the picture of a URL: the size of the screenshot of the plugin that names it
 * as its screenshot or its thumbnail, whose shape is the same, the width of a copy of that
 * screenshot with the same shape, or a default size.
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
  const isCopyUrl = copy => copy?.url === url;
  const isPictureOf = plugin => typeof url === 'string'
    && ([plugin?.screenshotUrl, plugin?.thumbnailUrl].includes(url) || listCopies(plugin).some(isCopyUrl));
  const plugin = fixturePlugins.find(isPictureOf);
  const hasSize = isPictureDimension(plugin?.imageWidth) && isPictureDimension(plugin?.imageHeight);
  if (!hasSize) {
    return DEFAULT_PICTURE_SIZE;
  }
  const copy = listCopies(plugin).find(isCopyUrl);
  if (!isPictureDimension(copy?.width)) {
    return { width: plugin.imageWidth, height: plugin.imageHeight };
  }

  return { width: copy.width, height: Math.round((plugin.imageHeight * copy.width) / plugin.imageWidth) };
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

export { drawPicture, findPictureSize, listPictureUrls };
