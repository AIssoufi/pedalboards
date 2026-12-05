// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

/**
 * Picks the small picture of a plugin, for a row or a dialog: its thumbnail, or else its
 * screenshot.
 *
 * @param {unknown} plugin - Plugin as the API gives it.
 * @returns {string} The address of the picture, or an empty text when it has none.
 * @example
 * pickPictureUrl({ thumbnailUrl: '', screenshotUrl: 'https://cdn/gate.png' });
 * // 'https://cdn/gate.png'
 */
export const pickPictureUrl = plugin => (
  [plugin?.thumbnailUrl, plugin?.screenshotUrl].find(isNonBlankText) ?? ''
);
