// Constants
import { ADMIN_PATHS, TRAILING_SLASHES } from './constants';

// Utils
import { isNonBlankText } from '../text';

/**
 * Gives the link of a page of the admin, which the CMS serves on its own origin.
 *
 * @param {Object} [params]
 * @param {unknown} [params.adminOrigin] - Address of the CMS (`VITE_BACKEND`), empty where the CMS
 *   is not deployed.
 * @param {string} [params.path] - Page of the admin, one of ADMIN_PATHS: the list of the plugins
 *   by default.
 * @returns {string|null} The link, or null without an address of the CMS, so that the site leaves
 *   the link out.
 * @example
 * buildAdminHref({ adminOrigin: 'http://localhost:3002', path: '/my-plugins' });
 * // 'http://localhost:3002/my-plugins'
 * buildAdminHref({ adminOrigin: '' }); // null
 */
export const buildAdminHref = ({ adminOrigin, path = ADMIN_PATHS.PLUGINS } = {}) => {
  if (!isNonBlankText(adminOrigin)) return null;

  return `${adminOrigin.trim().replace(TRAILING_SLASHES, '')}${path}`;
};
