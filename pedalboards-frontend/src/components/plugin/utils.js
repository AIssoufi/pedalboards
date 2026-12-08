// Constants
import { COMPARE_LABEL, DEFAULT_PEDAL_SIZES, FAVOURITE_LABEL, PEDAL_HEIGHT_PX } from './constants';

// Utils
import { toImageDimension } from '../../utils/image-dimension';
import { isNonBlankText } from '../../utils/text';

/**
 * A resized copy of the screenshot of a plugin, as the API gives it in `screenshotCopies`.
 *
 * @typedef {Object} ScreenshotCopy
 * @property {string} url - Address of the copy.
 * @property {number} width - Width of the copy in pixels.
 */

/**
 * Sources of the picture of a card, the attributes of its image.
 *
 * @typedef {Object} PedalPicture
 * @property {string} src - Address that the image loads: the narrowest copy of the screenshot, or
 *   the screenshot, or the thumbnail.
 * @property {string} [srcSet] - The copies of the screenshot with their widths, among which the
 *   browser picks one for the density of the screen. None without copies.
 * @property {string} [sizes] - Width of the pedal on the card, for that pick. None without copies.
 */

/** A character that would split an address of a `srcset` in two. */
const WHITESPACE_PATTERN = /\s/;

/**
 * Tells whether a value is a copy that a `srcset` can list: a non-blank address without spaces, and
 * a width of a whole number of pixels above 0.
 *
 * @param {*} copy - Copy read from the API.
 * @returns {boolean} Whether it is one.
 */
const isListableCopy = copy => {
  const hasAddress = isNonBlankText(copy?.url) && !WHITESPACE_PATTERN.test(copy.url);
  return hasAddress && toImageDimension(copy.width) !== undefined;
};

/**
 * Compares two copies, for a sort from the narrowest.
 *
 * @param {ScreenshotCopy} first - A copy.
 * @param {ScreenshotCopy} second - Another copy.
 * @returns {number} Below 0 when the first is narrower, above 0 when it is wider.
 */
const byWidth = (first, second) => first.width - second.width;

/**
 * Keeps the copies of a screenshot that a `srcset` can list, narrowest first, and one copy of each
 * width, since a `srcset` refuses two candidates of the same width.
 *
 * @param {*} copies - Copies read from the API.
 * @returns {Array<ScreenshotCopy>} The copies, none for anything but a list.
 * @example
 * toListableCopies([{ url: 'b.webp', width: 400 }, { url: 'a.webp', width: 200 }]);
 * // [{ url: 'a.webp', width: 200 }, { url: 'b.webp', width: 400 }]
 */
export const toListableCopies = (copies) => {
  if (!Array.isArray(copies)) {
    return [];
  }
  const sortedCopies = copies.filter(isListableCopy).toSorted(byWidth);
  const isFirstOfItsWidth = (copy, index) => index === 0 || copy.width !== sortedCopies[index - 1].width;
  return sortedCopies.filter(isFirstOfItsWidth);
};

/**
 * Gives the width of the pedal on a card, for the `sizes` attribute of its image: the pedal is
 * PEDAL_HEIGHT_PX high and keeps the proportions of its screenshot.
 *
 * @param {Object} params
 * @param {*} params.imageWidth - Width of the screenshot in pixels, from the API.
 * @param {*} params.imageHeight - Height of the screenshot in pixels, from the API.
 * @returns {string} The width in CSS pixels, rounded up, or DEFAULT_PEDAL_SIZES without a valid size.
 * @example
 * toPedalSizes({ imageWidth: 261, imageHeight: 430 }); // '116px'
 */
export const toPedalSizes = ({ imageWidth, imageHeight }) => {
  const width = toImageDimension(imageWidth);
  const height = toImageDimension(imageHeight);
  const hasSize = width !== undefined && height !== undefined;
  return hasSize ? `${Math.ceil((PEDAL_HEIGHT_PX * width) / height)}px` : DEFAULT_PEDAL_SIZES;
};

/**
 * Picks the sources of the picture of a card: the copies of the screenshot when the API gives
 * some, the browser loading the one that the density of the screen needs; otherwise the screenshot
 * itself, or the thumbnail when the screenshot is missing.
 *
 * @param {Object} params
 * @param {*} params.screenshotUrl - Address of the screenshot.
 * @param {*} params.thumbnailUrl - Address of the thumbnail.
 * @param {*} params.screenshotCopies - Resized copies of the screenshot, from the API.
 * @param {*} params.imageWidth - Width of the screenshot in pixels.
 * @param {*} params.imageHeight - Height of the screenshot in pixels.
 * @returns {PedalPicture|null} The sources, or null when there is neither a screenshot nor a
 *   thumbnail. The copies of a missing screenshot are ignored.
 * @example
 * buildPedalPicture({
 *   screenshotUrl: 'https://example.com/abgate.png',
 *   screenshotCopies: [{ url: 'https://example.com/abgate-200w.webp', width: 200 }],
 *   imageWidth: 261,
 *   imageHeight: 430
 * });
 * // { src: 'https://example.com/abgate-200w.webp', srcSet: 'https://example.com/abgate-200w.webp 200w', sizes: '116px' }
 */
export const buildPedalPicture = ({ screenshotUrl, thumbnailUrl, screenshotCopies, imageWidth, imageHeight }) => {
  if (!isNonBlankText(screenshotUrl)) {
    return isNonBlankText(thumbnailUrl) ? { src: thumbnailUrl } : null;
  }
  const copies = toListableCopies(screenshotCopies);
  if (copies.length === 0) {
    return { src: screenshotUrl };
  }
  return {
    src: copies[0].url,
    srcSet: copies.map(({ url, width }) => `${url} ${width}w`).join(', '),
    sizes: toPedalSizes({ imageWidth, imageHeight })
  };
};

/**
 * Builds the name of the favourite button of a card, which stays the same whether the plugin is a
 * favourite or not: its pressed state tells which.
 *
 * @param {unknown} title - Title of the plugin.
 * @returns {string} Such as "Favourite abGate", or "Favourite" alone without a title.
 * @example
 * buildFavouriteButtonName('abGate'); // 'Favourite abGate'
 */
export const buildFavouriteButtonName = title => (
  isNonBlankText(title) ? `${FAVOURITE_LABEL} ${title.trim()}` : FAVOURITE_LABEL
);

/**
 * Builds the name of the "Compare" checkbox of a card, which screen readers meet once per card.
 *
 * @param {unknown} title - Title of the plugin.
 * @returns {string} Such as "Compare abGate", or "Compare" alone without a title.
 * @example
 * buildCompareCheckboxName('abGate'); // 'Compare abGate'
 */
export const buildCompareCheckboxName = title => (
  isNonBlankText(title) ? `${COMPARE_LABEL} ${title.trim()}` : COMPARE_LABEL
);
