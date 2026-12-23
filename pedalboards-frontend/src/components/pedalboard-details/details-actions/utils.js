// Constants
import { NO_OFFICIAL_PAGE_TEXT } from './constants';

// Utils
import { buildDownloadText } from '../../../utils/download-text';
import { getOfficialSite } from '../../../utils/official-page';

/**
 * Builds the text under the link to the official page: it names the site before the click, then the
 * download to take there when the plugin comes with others, since that page may not name the plugin.
 *
 * @param {Object} params
 * @param {URL | null} params.officialPage - Address of the official page, null without one.
 * @param {unknown} [params.packageName] - Name of the download that holds the plugin with others,
 *   as the API gives it.
 * @returns {string} One sentence, or two with a download.
 * @example
 * buildOfficialPageText({ officialPage: new URL('https://gitlab.com/drobilla/fomp'), packageName: 'Fomp' });
 * // 'Opens gitlab.com in a new tab. In the Fomp download.'
 * buildOfficialPageText({ officialPage: null }); // 'No official page is known for this plugin.'
 */
export const buildOfficialPageText = ({ officialPage, packageName }) => {
  const siteSentence = officialPage === null
    ? NO_OFFICIAL_PAGE_TEXT
    : `Opens ${getOfficialSite(officialPage)} in a new tab.`;
  const downloadText = buildDownloadText(packageName);

  return downloadText === '' ? siteSentence : `${siteSentence} ${downloadText}.`;
};
