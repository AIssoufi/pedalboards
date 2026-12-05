// Constants
import { ADMIN_PANEL_PATH } from './constants';

/**
 * Gives the link of the admin panel, which the CMS serves.
 *
 * @param {string} [cmsUrl] - Address of the CMS (`VITE_BACKEND`), empty where the CMS is not
 *   deployed.
 * @returns {string|null} The link, or null without a CMS address, so that the account menu of
 *   the owner leaves it out.
 * @example
 * getAdminPanelUrl('http://localhost:3002'); // 'http://localhost:3002/plugins'
 * getAdminPanelUrl(''); // null
 */
const getAdminPanelUrl = cmsUrl => (cmsUrl ? `${cmsUrl}${ADMIN_PANEL_PATH}` : null);

/**
 * Tells whether a click landed on a link or inside one, such as on the badge of a link.
 *
 * @param {EventTarget | null} [target] - Target of the click.
 * @returns {boolean} True inside a link with an address.
 */
const isInsideLink = target => target instanceof Element && target.closest('a[href]') !== null;

export {
  getAdminPanelUrl,
  isInsideLink
};
