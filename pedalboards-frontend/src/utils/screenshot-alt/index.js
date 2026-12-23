// Constants
import { GENERIC_SCREENSHOT_ALT } from './constants';

// Utils
import { isNonBlankText } from '../text';

/**
 * Gives the text alternative of the screenshot of a plugin, which names the plugin by its title
 * so that each screenshot, and the link around it, reads differently.
 *
 * @param {*} title - Title of the plugin: its label, else its name (see `getPluginOwnTitle`).
 * @returns {string} "Screenshot of" and the trimmed title, or a generic text when the title is
 *   not a text with a character other than a space.
 * @example
 * toScreenshotAlt('Spice'); // 'Screenshot of Spice'
 * toScreenshotAlt(undefined); // 'Plugin screenshot'
 */
const toScreenshotAlt = (title) => {
  if (!isNonBlankText(title)) return GENERIC_SCREENSHOT_ALT;

  return `Screenshot of ${title.trim()}`;
};

export { toScreenshotAlt };
