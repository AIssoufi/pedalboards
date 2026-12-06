// Constants
import { SIGN_IN_PATHNAME } from '../../constants/routes';
import { DEFAULT_NEXT_PATH, MAX_NEXT_PATH_LENGTH, NEXT_PARAM } from './constants';

// Utils
import * as Env from '../env';

/**
 * Gives the origin of an absolute address.
 *
 * @param {unknown} address - Address to read.
 * @returns {string} Its origin, such as `https://admin.pedalboards.issoufi.fr`, or an empty text
 *   when it is not an absolute address.
 */
const toOrigin = (address) => {
  const isAddress = typeof address === 'string' && URL.canParse(address);
  return isAddress ? new URL(address).origin : '';
};

// Origin of the admin, whose pages send the owner and the authors here to sign in, then back
const ADMIN_ORIGIN = toOrigin(Env.get('backend'));

/**
 * Tells whether a path is a page of the site to go back to: it starts with one `/`, is not the
 * sign-in page itself, and could not send the visitor to another site, as `//other.site` or
 * `/\other.site` would.
 *
 * @param {unknown} value - Path to check.
 * @returns {boolean} Whether the sign-in can go back to it.
 */
const isNextPath = (value) => {
  const isShortText = typeof value === 'string' && value.length <= MAX_NEXT_PATH_LENGTH;
  if (!isShortText) return false;

  const isLocalPath = value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\');
  const isSignInPage = value === SIGN_IN_PATHNAME || value.startsWith(`${SIGN_IN_PATHNAME}?`);
  return isLocalPath && !isSignInPage;
};

/**
 * Tells whether an address is a page of the admin, which the sign-in goes back to once the session
 * is open: the admin shares the session of the site.
 *
 * @param {unknown} value - Address to check.
 * @returns {boolean} Whether it is a full address on the origin of the admin.
 * @example
 * isAdminAddress('https://admin.pedalboards.issoufi.fr/plugins'); // true, once deployed
 * isAdminAddress('/board'); // false
 */
export const isAdminAddress = (value) => {
  const isShortText = typeof value === 'string' && value.length <= MAX_NEXT_PATH_LENGTH;
  return isShortText && ADMIN_ORIGIN !== '' && toOrigin(value) === ADMIN_ORIGIN;
};

/**
 * Leaves the site for a page of the admin, in place of the sign-in page, which the back button
 * then skips. A function of its own, which the tests replace, since jsdom cannot leave a page.
 *
 * @param {string} address - Page of the admin, which `isAdminAddress` accepted.
 */
export const leaveForAdmin = (address) => {
  window.location.replace(address);
};

/**
 * Reads the page that the sign-in page goes back to, from its query string: a page of the site,
 * or of the admin.
 *
 * @param {string} [search] - Query string of the sign-in page, such as `?next=%2Fboard`.
 * @returns {string} The page, or DEFAULT_NEXT_PATH when the query names none, or one of another
 *   site.
 * @example
 * readNextPath('?next=%2Fboard%3Fchain%3Dabgate'); // '/board?chain=abgate'
 * readNextPath('?next=https%3A%2F%2Fother.site'); // '/plugins'
 */
export const readNextPath = (search = '') => {
  const next = new URLSearchParams(search).get(NEXT_PARAM);
  const canGoBack = isNextPath(next) || isAdminAddress(next);
  return canGoBack ? next : DEFAULT_NEXT_PATH;
};

/**
 * Builds the address of the sign-in page, which goes back to a page once signed in.
 *
 * @param {string} [nextPath] - Page to go back to; DEFAULT_NEXT_PATH when it is not a page of
 *   the site.
 * @returns {string} The address, such as `/signin?next=%2Fboard`.
 */
export const buildSignInHref = (nextPath) => {
  const next = isNextPath(nextPath) ? nextPath : DEFAULT_NEXT_PATH;
  const query = new URLSearchParams({ [NEXT_PARAM]: next });
  return `${SIGN_IN_PATHNAME}?${query}`;
};

/**
 * Builds the address of the sign-in page from the page shown: it goes back to that page, or, on
 * the sign-in page itself, to the page that it already goes back to.
 *
 * @param {Object} [location]
 * @param {string} [location.pathname] - Path of the page shown, such as `/board`.
 * @param {string} [location.search] - Its query string, such as `?chain=abgate`.
 * @returns {string} The address of the sign-in page.
 * @example
 * buildSignInHrefFrom({ pathname: '/board', search: '?chain=abgate' });
 * // '/signin?next=%2Fboard%3Fchain%3Dabgate'
 */
export const buildSignInHrefFrom = ({ pathname = '', search = '' } = {}) => {
  const isSignInPage = pathname === SIGN_IN_PATHNAME;
  return buildSignInHref(isSignInPage ? readNextPath(search) : `${pathname}${search}`);
};
