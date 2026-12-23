// Constants
import { NO_OFFICIAL_PAGE_TEXT } from './constants';

// Utils
import { getOfficialSite } from '../../../utils/official-page';

/**
 * Builds the sentence about the official page, which names its site before the click.
 *
 * @param {URL | null} officialPage - Address of the official page, null without one.
 * @returns {string} Such as "Opens quitte.de in a new tab."
 */
export const buildOfficialPageSentence = officialPage => (
  officialPage === null ? NO_OFFICIAL_PAGE_TEXT : `Opens ${getOfficialSite(officialPage)} in a new tab.`
);
