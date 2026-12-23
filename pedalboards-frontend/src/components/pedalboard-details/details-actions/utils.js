// Constants
import { NO_OFFICIAL_PAGE_TEXT, WEB_ADDRESS_PATTERN, WWW_PREFIX } from './constants';

/**
 * Reads the official page of a plugin as the address of a link.
 *
 * @param {unknown} officialUrl - Official page that the API sends.
 * @returns {URL | null} The address, or null when it is missing, broken, or not an http or https
 *   address, such as `javascript:alert(1)`.
 */
export const parseOfficialUrl = (officialUrl) => {
  if (typeof officialUrl !== 'string' || !WEB_ADDRESS_PATTERN.test(officialUrl)) return null;

  try {
    return new URL(officialUrl);
  } catch {
    return null;
  }
};

/**
 * Builds the sentence about the official page, which names its site before the click.
 *
 * @param {URL | null} officialPage - Address of the official page, null without one.
 * @returns {string} Such as "Opens quitte.de in a new tab."
 */
export const buildOfficialPageSentence = (officialPage) => {
  if (officialPage === null) return NO_OFFICIAL_PAGE_TEXT;

  const { host } = officialPage;
  const site = host.startsWith(WWW_PREFIX) ? host.slice(WWW_PREFIX.length) : host;
  return `Opens ${site} in a new tab.`;
};
