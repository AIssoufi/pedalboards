// Utils
import { isNonBlankText } from '../text';

/**
 * Says in which download a plugin is found, for a plugin that comes with others. The page of the
 * plugin and the list of what to install say it with the same words.
 *
 * @param {unknown} packageName - Name of the download, as the API gives it.
 * @returns {string} The text, without a final period, or an empty text when the name is not a text
 *   other than spaces.
 * @example
 * buildDownloadText(' Fomp '); // 'In the Fomp download'
 * buildDownloadText(null); // ''
 */
const buildDownloadText = packageName => (
  isNonBlankText(packageName) ? `In the ${packageName.trim()} download` : ''
);

export { buildDownloadText };
