// The rules of the resized copies of the seed screenshots: their widths, the names of their files
// and the check of the folder that holds them. generate-screenshot-copies.js writes the copies and
// check-screenshot-copies.js reads them, both through these functions (decision 0020).
import {
	COPY_HASH_LENGTH, MAX_NARROW_COPY_BYTES, NARROW_COPY_WIDTH, SCREENSHOT_COPY_WIDTHS
} from './constants.js';

/**
 * A resized copy of a screenshot, as data/screenshot-copies.json lists it.
 *
 * @typedef {Object} ListedCopy
 * @property {string} file - Name of its file in public/api/screenshots.
 * @property {number} width - Its width in pixels.
 */

/**
 * A file of the folder of the copies.
 *
 * @typedef {Object} CopyFile
 * @property {string} name - Name of the file.
 * @property {number} size - Its size in bytes.
 */

/**
 * Compares two numbers, for an ascending sort.
 *
 * @param {number} first - A number.
 * @param {number} second - Another number.
 * @returns {number} Below 0 when the first is smaller, above 0 when it is greater.
 */
const byAscendingNumber = (first, second) => first - second;

/**
 * Tells whether a value is a width in pixels: a whole number above 0.
 *
 * @param {unknown} value - Width to check.
 * @returns {boolean} Whether it is one.
 */
const isPixelWidth = value => Number.isInteger(value) && value > 0;

/**
 * Gives the widths of the copies of a screenshot: each aimed width, or the width of the screenshot
 * when it is narrower, so that no copy is enlarged. Each width comes once, narrowest first.
 *
 * @param {Object} params
 * @param {unknown} params.sourceWidth - Width of the screenshot in pixels.
 * @param {number[]} [params.targetWidths] - Widths to aim at, SCREENSHOT_COPY_WIDTHS by default.
 * @returns {number[]} The widths, or none when the width of the screenshot is not a whole number
 *   above 0.
 * @example
 * toCopyWidths({ sourceWidth: 261 }); // [200, 261]
 * toCopyWidths({ sourceWidth: 150 }); // [150]
 */
export const toCopyWidths = ({ sourceWidth, targetWidths = SCREENSHOT_COPY_WIDTHS }) => {
	if (!isPixelWidth(sourceWidth)) {
		return [];
	}
	const widths = targetWidths.filter(isPixelWidth).map(width => Math.min(width, sourceWidth));
	return [...new Set(widths)].toSorted(byAscendingNumber);
};

/**
 * Names the file of a copy after its plugin, its width and the start of the hash of its bytes, so
 * that a new copy gets a new address and a browser may keep each one for good.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the plugin.
 * @param {number} params.width - Width of the copy in pixels.
 * @param {string} params.hash - Hexadecimal SHA-256 of the bytes of the copy.
 * @returns {string} The name of the file.
 * @example
 * toCopyFileName({ id: 'abgate', width: 200, hash: '0123456789abcdef' }); // 'abgate-200w-01234567.webp'
 */
export const toCopyFileName = ({ id, width, hash }) => `${id}-${width}w-${hash.slice(0, COPY_HASH_LENGTH)}.webp`;

/**
 * Lists what is wrong in the folder of the copies against their list: a listed copy without its
 * file, a copy of at most NARROW_COPY_WIDTH pixels heavier than MAX_NARROW_COPY_BYTES, and a file
 * that no screenshot lists, which the Worker would serve for nothing.
 *
 * @param {Object} params
 * @param {Record<string, ListedCopy[]>} params.copyList - Copies of each screenshot, by its address,
 *   as data/screenshot-copies.json holds them.
 * @param {CopyFile[]} params.files - Files of the folder of the copies.
 * @returns {string[]} One sentence per problem, none when the folder matches the list.
 */
export const findCopyProblems = ({ copyList, files }) => {
	const sizes = new Map(files.map(({ name, size }) => [name, size]));
	const copies = Object.values(copyList).flat();
	const listedFiles = new Set(copies.map(({ file }) => file));
	const isMissing = ({ file }) => !sizes.has(file);
	const isTooHeavy = ({ file, width }) => {
		const isNarrow = width <= NARROW_COPY_WIDTH;
		return isNarrow && sizes.get(file) > MAX_NARROW_COPY_BYTES;
	};
	const isUnlisted = ({ name }) => !listedFiles.has(name);

	return [
		...copies.filter(isMissing).map(({ file }) => `${file} is listed, but its file is missing`),
		...copies.filter(isTooHeavy).map(({ file }) => (
			`${file} weighs ${sizes.get(file)} bytes, above the ${MAX_NARROW_COPY_BYTES} of a copy of ${NARROW_COPY_WIDTH} pixels`
		)),
		...files.filter(isUnlisted).map(({ name }) => `${name} is listed for no screenshot`)
	];
};
