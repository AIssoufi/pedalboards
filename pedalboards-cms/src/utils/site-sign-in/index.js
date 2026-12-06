// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

// Constants
import { NEXT_PARAM, SITE_SIGN_IN_PATH } from './constants';

/**
 * Builds the address of the sign-in page of the site, which goes back to a page of the admin once
 * signed in.
 *
 * @param {Object} [params]
 * @param {string} [params.siteUrl] - Address of the site, such as `https://pedalboards.issoufi.fr`.
 * @param {string} [params.next] - Full address of the page of the admin to go back to.
 * @returns {string} The address, or an empty text without a valid address of the site.
 * @example
 * buildSiteSignInAddress({ siteUrl: 'http://localhost:3001', next: 'http://localhost:3002/plugins' });
 * // 'http://localhost:3001/signin?next=http%3A%2F%2Flocalhost%3A3002%2Fplugins'
 */
export const buildSiteSignInAddress = ({ siteUrl, next } = {}) => {
  const hasSiteUrl = isNonBlankText(siteUrl) && URL.canParse(SITE_SIGN_IN_PATH, siteUrl);
  if (!hasSiteUrl) return '';

  const address = new URL(SITE_SIGN_IN_PATH, siteUrl);
  if (isNonBlankText(next)) address.searchParams.set(NEXT_PARAM, next);
  return address.href;
};

/**
 * Leaves the admin for a page of the site. A function of its own, which the tests replace, since
 * jsdom cannot leave a page.
 *
 * @param {Object} params
 * @param {string} params.address - Address of the page.
 * @param {boolean} [params.isReplacing=false] - Whether the page takes the place of this one in
 *   the history, so that the back button skips this one.
 */
export const leaveAdminFor = ({ address, isReplacing = false }) => {
  if (isReplacing) {
    window.location.replace(address);
    return;
  }
  window.location.assign(address);
};
