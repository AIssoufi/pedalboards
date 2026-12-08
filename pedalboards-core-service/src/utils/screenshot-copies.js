// The resized copies of the seed screenshots, which the cards of the site load in place of the full
// screenshots (decision 0020). scripts/generate-screenshot-copies.js writes their list.
import SCREENSHOT_COPY_LIST from '../../data/screenshot-copies.json';
import { SCREENSHOT_COPY_ROUTE } from '../constants.js';

/**
 * A resized copy of a screenshot, as the API gives it.
 *
 * @typedef {Object} ScreenshotCopy
 * @property {string} url - Address of the copy.
 * @property {number} width - Width of the copy in pixels.
 */

/**
 * Gives the address that serves a copy.
 *
 * @param {Object} params
 * @param {string} params.origin - Origin of the API, such as `https://pedalboards.issoufi.fr`.
 * @param {string} params.file - Name of the file of the copy.
 * @returns {string} The address, such as
 *   `https://pedalboards.issoufi.fr/api/screenshots/abgate-200w-d3e57da8.webp`.
 */
export const toScreenshotCopyUrl = ({ origin, file }) => `${origin}/api${SCREENSHOT_COPY_ROUTE}/${encodeURIComponent(file)}`;

/**
 * Finds the copies of a screenshot by its address. A screenshot that the owner replaced has a new
 * address, so it gets no copy, rather than the copies of the former one.
 *
 * @param {Object} params
 * @param {unknown} params.screenshotUrl - Address of the screenshot of a plugin.
 * @param {string} [params.origin] - Origin of the API, PUBLIC_ORIGIN.
 * @param {Record<string, Array<{ file: string, width: number }>>} [params.copyList] - Copies of each
 *   screenshot, by its address: data/screenshot-copies.json by default.
 * @returns {ScreenshotCopy[]} Its copies, narrowest first; none for a screenshot without copies, or
 *   without an origin to serve them from.
 */
export const findScreenshotCopies = ({ screenshotUrl, origin, copyList = SCREENSHOT_COPY_LIST }) => {
	const hasOrigin = typeof origin === 'string' && origin !== '';
	const hasCopies = typeof screenshotUrl === 'string' && Object.hasOwn(copyList, screenshotUrl);
	if (!hasOrigin || !hasCopies) {
		return [];
	}
	return copyList[screenshotUrl].map(({ file, width }) => ({ url: toScreenshotCopyUrl({ origin, file }), width }));
};

/**
 * Gives a plugin of the API the copies of its screenshot, in `screenshotCopies`: those that the
 * admin made of an uploaded image and the database holds (decision 0021), or else those of its
 * seed screenshot.
 *
 * @param {Object} params
 * @param {Record<string, unknown>} params.plugin - Plugin, from toPlugin.
 * @param {string} [params.origin] - Origin of the API, PUBLIC_ORIGIN.
 * @returns {Record<string, unknown>} The plugin with its copies, an empty list when it has none.
 */
export const addScreenshotCopies = ({ plugin, origin }) => {
	const hasStoredCopies = Array.isArray(plugin.screenshotCopies) && plugin.screenshotCopies.length > 0;
	return {
		...plugin,
		screenshotCopies: hasStoredCopies
			? plugin.screenshotCopies
			: findScreenshotCopies({ screenshotUrl: plugin.screenshotUrl, origin })
	};
};
