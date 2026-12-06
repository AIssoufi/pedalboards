// Constants
import { SECURE_PROTOCOL } from './constants';

/**
 * Tells whether the API gave an address of a provider to send the visitor to: a secure address
 * of another site, such as the sign-in page of GitHub.
 *
 * @param {unknown} value - Address that the API gave.
 * @returns {boolean} Whether the page can leave for it.
 * @example
 * isProviderUrl('https://github.com/login/oauth/authorize?client_id=x'); // true
 * isProviderUrl('javascript:alert(1)'); // false
 */
export const isProviderUrl = (value) => {
  if (typeof value !== 'string') return false;
  try {
    return new URL(value).protocol === SECURE_PROTOCOL;
  } catch {
    return false;
  }
};

/**
 * Leaves the site for the page of a provider, to sign in or to connect an account. A function of
 * its own, which the tests replace, since jsdom cannot leave a page.
 *
 * @param {string} url - Address of the provider, which `isProviderUrl` accepted.
 */
export const leaveForProvider = (url) => {
  window.location.assign(url);
};
