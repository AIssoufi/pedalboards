// Utils
import { isNonBlankText } from '../../../../utils/text';

/**
 * Picks the picture of a pedal of a card: the thumbnail of its plugin, small enough for a card,
 * else its screenshot.
 *
 * @param {Object} [plugin] - Plugin of the pedal, missing while it loads or when the catalogue
 *   lacks it.
 * @returns {string | null} The URL of the picture, or null when the plugin has none.
 * @example
 * pickPreviewPicture({ thumbnailUrl: '/img/abgate-thumb.png' }); // '/img/abgate-thumb.png'
 * pickPreviewPicture(undefined); // null
 */
export const pickPreviewPicture = (plugin) => {
  if (isNonBlankText(plugin?.thumbnailUrl)) return plugin.thumbnailUrl;
  return isNonBlankText(plugin?.screenshotUrl) ? plugin.screenshotUrl : null;
};
