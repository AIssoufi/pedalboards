// Reads the resized copies of a plugin image, which the admin makes in the browser and sends with
// the image of the plugin form, or with the approval of a proposed picture (decision 0021).
import {
	IMAGE_COPY_FIELD_PREFIX, IMAGE_COPY_SLOTS, IMAGE_COPY_TYPE, MAX_IMAGE_COPY_BYTES
} from '../constants.js';
import { InvalidInputError } from '../errors.js';
import { WEBP_HEADER_LENGTH, readWebpWidth } from './webp-width.js';

/**
 * A resized copy of an uploaded image, read from the form.
 *
 * @typedef {Object} ImageCopy
 * @property {number} slot - Widest that the copy may be, one of IMAGE_COPY_SLOTS, which names it.
 * @property {number} width - Width of the copy in pixels, read from its bytes.
 * @property {File} file - The copy, a WebP image.
 */

/**
 * Gives the name of the form field of the copy of a slot.
 *
 * @param {number} slot - One of IMAGE_COPY_SLOTS.
 * @returns {string} The name, such as `imageCopy200`.
 */
export const toImageCopyField = slot => `${IMAGE_COPY_FIELD_PREFIX}${slot}`;

/**
 * Tells whether a form value is a file with bytes: an empty file input sends a file of 0 bytes.
 *
 * @param {unknown} file - Value of a form field.
 * @returns {boolean} Whether it is a file of at least one byte.
 */
const isGivenFile = file => file instanceof File && file.size > 0;

/**
 * Reads the copy of one slot: a WebP image of MAX_IMAGE_COPY_BYTES at most, no wider than its slot.
 *
 * @param {Object} params
 * @param {number} params.slot - Slot of the copy.
 * @param {File} params.file - File of its field.
 * @returns {Promise<ImageCopy>} The copy, with its width.
 * @throws {InvalidInputError} When the file is not such a copy.
 */
const readImageCopy = async ({ slot, file }) => {
	if (file.type !== IMAGE_COPY_TYPE) {
		throw new InvalidInputError('Unsupported image copy type');
	}
	if (file.size > MAX_IMAGE_COPY_BYTES) {
		throw new InvalidInputError('Image copy too large');
	}
	const width = readWebpWidth(new Uint8Array(await file.slice(0, WEBP_HEADER_LENGTH).arrayBuffer()));
	if (width === null) {
		throw new InvalidInputError('The image copy is not a WebP image');
	}
	if (width > slot) {
		throw new InvalidInputError(`The image copy is wider than ${slot} pixels`);
	}
	return { slot, width, file };
};

/**
 * Reads the copies that a plugin form sends with its image, or a decision with the picture of the
 * proposal it approves, one per slot at most, in the fields `imageCopy200` and `imageCopy400`. A
 * form may send fewer copies than slots, or none, when the browser of the admin could not make them.
 *
 * @param {Object} params
 * @param {Record<string, unknown>} [params.files] - Files of the form, by name.
 * @param {boolean} [params.hasImage=false] - Whether the form holds the image of the copies, or a
 *   picture to approve that they go with.
 * @returns {Promise<ImageCopy[]>} The copies, narrowest slot first; none without copies.
 * @throws {InvalidInputError} When a form sends copies without an image, or a copy is not a WebP
 *   image of its slot.
 * @example
 * await readImageCopies({ files: { image, imageCopy200: copy }, hasImage: true });
 * // [{ slot: 200, width: 200, file: copy }]
 */
export const readImageCopies = async ({ files, hasImage = false } = {}) => {
	const givenCopies = IMAGE_COPY_SLOTS
		.map(slot => ({ slot, file: files?.[toImageCopyField(slot)] }))
		.filter(({ file }) => isGivenFile(file));
	if (!givenCopies.length) {
		return [];
	}
	if (!hasImage) {
		throw new InvalidInputError('Image copies without an image');
	}
	return Promise.all(givenCopies.map(readImageCopy));
};
