// Reads the size of a new plugin image, which the admin reads in the browser when it makes the
// copies, and sends with the image of the plugin form or with the approval of a proposed picture
// (#388). The cards of the site reserve the place of the image with it, and pick its copy.
import { POSITIVE_INTEGER_PATTERN } from '../constants.js';
import { InvalidInputError } from '../errors.js';

/**
 * Size of a new image, in the columns of the plugin that hold it.
 *
 * @typedef {Object} ImageSize
 * @property {number | null} imageWidth - Width of the image in pixels, null when the form gives none.
 * @property {number | null} imageHeight - Height of the image in pixels, null when the form gives none.
 */

/**
 * Size of a new image whose form gives none, when the browser of the admin could not decode it:
 * the size of the former image no longer holds, and the cards then take their default width.
 */
const UNKNOWN_IMAGE_SIZE = Object.freeze({ imageWidth: null, imageHeight: null });

/**
 * Tells whether a value is a whole number of pixels, at least 1, that JavaScript holds exactly.
 *
 * @param {unknown} value - A parsed side of the size.
 * @returns {boolean} Whether it is.
 */
const isPixelCount = value => Number.isSafeInteger(value) && value >= 1;

/**
 * Parses one side of the size of an image: a number from a JSON body, or digits from a form.
 *
 * @param {unknown} value - The width or the height, such as `430` or `'430'`.
 * @returns {number} The side in pixels.
 * @throws {InvalidInputError} When it is not a whole number of pixels above 0.
 * @example
 * parseImageDimension('430'); // 430
 * parseImageDimension(430); // 430
 * parseImageDimension('0'); // throws InvalidInputError
 */
export const parseImageDimension = (value) => {
	const isDigitText = typeof value === 'string' && POSITIVE_INTEGER_PATTERN.test(value);
	const dimension = isDigitText ? Number(value) : value;
	if (!isPixelCount(dimension)) {
		throw new InvalidInputError('The image size is not a whole number of pixels above 0');
	}
	return dimension;
};

/**
 * Reads the size that a form gives with a new image, in the fields `imageWidth` and `imageHeight`.
 * Without a new image, the plugin keeps the size of its image, so nothing is read.
 *
 * @param {Object} [params]
 * @param {Record<string, unknown>} [params.body] - Text fields of the form, or its JSON body.
 * @param {boolean} [params.hasImage=false] - Whether the form holds a new image, or a picture to
 *   approve that the size goes with.
 * @returns {Partial<ImageSize>} Nothing without an image; with one, its size, or null for both
 *   sides when the form gives none.
 * @throws {InvalidInputError} When a size comes without an image, gives one side alone, or a side
 *   is not a whole number of pixels above 0.
 * @example
 * readImageSize({ body: { imageWidth: '261', imageHeight: '430' }, hasImage: true });
 * // { imageWidth: 261, imageHeight: 430 }
 * readImageSize({ body: {}, hasImage: true }); // { imageWidth: null, imageHeight: null }
 * readImageSize({ body: {}, hasImage: false }); // {}
 */
export const readImageSize = ({ body, hasImage = false } = {}) => {
	const { imageWidth, imageHeight } = body ?? {};
	const givenSideCount = [imageWidth, imageHeight].filter(side => side !== undefined).length;
	if (givenSideCount === 0) {
		return hasImage ? { ...UNKNOWN_IMAGE_SIZE } : {};
	}
	if (!hasImage) {
		throw new InvalidInputError('An image size without an image');
	}
	const isHalfSize = givenSideCount === 1;
	if (isHalfSize) {
		throw new InvalidInputError('The image size needs its width and its height');
	}
	return { imageWidth: parseImageDimension(imageWidth), imageHeight: parseImageDimension(imageHeight) };
};
