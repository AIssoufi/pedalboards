// Utils
import { toImageDimension } from '../../../../utils/image-dimension';
import { isNonBlankText } from '../../../../utils/text';

/**
 * Picture of a pedal in the chain.
 *
 * @typedef {Object} PedalPicture
 * @property {string} url - URL of the picture.
 * @property {number} [width] - Width in pixels, which reserves the box of the picture.
 * @property {number} [height] - Height in pixels.
 */

/**
 * Names the pill of a pedal for screen readers: its state, the plugin, and what a click does.
 * The visible state starts each part of the name, so that voice control finds the button.
 *
 * @param {Object} params
 * @param {string} params.title - Title of the plugin.
 * @param {boolean} params.isOn - Whether the pedal is on.
 * @returns {string} Such as "AutoFilter on, click to bypass".
 */
export const buildBypassLabel = ({ title, isOn }) => (
  isOn ? `${title} on, click to bypass` : `${title} bypassed, click to turn on`
);

/**
 * Picks the picture of a pedal of the chain: its screenshot, sharp at the size of a slot, else its
 * thumbnail. Only the screenshot has a known size.
 *
 * @param {Object} [plugin] - Plugin of the pedal.
 * @returns {PedalPicture | null} The picture, or null when the plugin has none.
 */
export const pickPedalPicture = (plugin) => {
  if (isNonBlankText(plugin?.screenshotUrl)) {
    return {
      url: plugin.screenshotUrl,
      width: toImageDimension(plugin.imageWidth),
      height: toImageDimension(plugin.imageHeight)
    };
  }

  return isNonBlankText(plugin?.thumbnailUrl) ? { url: plugin.thumbnailUrl } : null;
};
