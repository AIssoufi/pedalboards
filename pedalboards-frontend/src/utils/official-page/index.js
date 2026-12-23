// Constants
import { ESCAPE_MARK, WEB_ADDRESS_PATTERN, WWW_PREFIX } from './constants';

/**
 * Reads the official page of a plugin as the address of a link.
 *
 * @param {unknown} officialUrl - Official page that the API sends.
 * @returns {URL | null} The address, or null when it is missing, broken, or not an http or https
 *   address, such as `javascript:alert(1)`. A host with a space is broken in every browser.
 */
const parseOfficialUrl = (officialUrl) => {
  if (typeof officialUrl !== 'string' || !WEB_ADDRESS_PATTERN.test(officialUrl)) return null;

  try {
    const address = new URL(officialUrl);
    const isHostBroken = address.hostname.includes(ESCAPE_MARK);

    return isHostBroken ? null : address;
  } catch {
    return null;
  }
};

/**
 * Names the site of an official page, so that a link says where it goes before the click.
 *
 * @param {URL} officialPage - Address of the official page.
 * @returns {string} Its host, without `www.`.
 * @example
 * getOfficialSite(new URL('https://www.example.com/doc')); // 'example.com'
 */
const getOfficialSite = ({ host }) => (
  host.startsWith(WWW_PREFIX) ? host.slice(WWW_PREFIX.length) : host
);

export { getOfficialSite, parseOfficialUrl };
