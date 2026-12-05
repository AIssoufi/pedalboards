// Constants
import { SIGN_IN_PATHNAME } from '../../constants/routes';
import { NEXT_PARAM } from '../../utils/sign-in-link/constants';
import {
  EMAIL_PATTERN, LINK_ERRORS, MESSAGES, SECURE_PROTOCOL, STATUSES, TURNSTILE_SCRIPT_URL
} from './constants';

/**
 * Tells whether a text is shaped as an email address, spaces around it aside.
 *
 * @param {unknown} value - Text typed in the field.
 * @returns {boolean} Whether the form can send it.
 * @example
 * isEmailAddress(' lea@example.com '); // true
 * isEmailAddress('lea.martin@'); // false
 */
export const isEmailAddress = value => typeof value === 'string' && EMAIL_PATTERN.test(value.trim());

/**
 * Builds the pages that the API sends the visitor back to: the page they came from once signed
 * in, and the sign-in page, which goes back to that page too, when the sign-in fails.
 *
 * @param {string} nextPath - Page to go back to, as `readNextPath` gives it.
 * @returns {import('../../services/account.service').SignInCallbacks} The two paths.
 * @example
 * buildSignInCallbacks('/board');
 * // { callbackURL: '/board', errorCallbackURL: '/signin?next=%2Fboard' }
 */
export const buildSignInCallbacks = (nextPath) => {
  const query = new URLSearchParams({ [NEXT_PARAM]: nextPath });
  return { callbackURL: nextPath, errorCallbackURL: `${SIGN_IN_PATHNAME}?${query}` };
};

/**
 * Gives the message of a sign-in that failed away from the page, which the API names in the
 * `error` parameter of the sign-in page.
 *
 * @param {unknown} error - Value of the parameter, null without one.
 * @returns {string|null} The message: the link expired or was used, or the sign-in failed; null
 *   without an error.
 */
export const readSignInError = (error) => {
  const hasError = typeof error === 'string' && error.trim() !== '';
  if (!hasError) return null;
  return LINK_ERRORS.includes(error) ? MESSAGES.LINK_EXPIRED : MESSAGES.SIGN_IN_FAILED;
};

/**
 * Gives the message of a request of the page that failed, from the HTTP status of its answer.
 *
 * @param {Object} [error] - Error of the request, a `RequestError`, whose `status` is missing
 *   when no answer came, or marked `isCheckError` when the Turnstile check failed in the page.
 * @returns {string} The message to show.
 */
export const toRequestErrorMessage = (error) => {
  if (error?.isCheckError) return MESSAGES.CHECK_FAILED;

  switch (error?.status) {
    case STATUSES.BAD_REQUEST:
    case STATUSES.FORBIDDEN:
      return MESSAGES.CHECK_FAILED;
    case STATUSES.TOO_MANY_REQUESTS:
      return MESSAGES.TOO_MANY_LINKS;
    case STATUSES.NOT_FOUND:
    case STATUSES.SERVICE_UNAVAILABLE:
      return MESSAGES.UNAVAILABLE;
    default:
      return MESSAGES.NETWORK;
  }
};

/**
 * Builds the error of a Turnstile check that failed, timed out or could not load.
 *
 * @param {string} message - What went wrong, for the console and the tests.
 * @returns {Error & { isCheckError: true }} The error, which `toRequestErrorMessage` explains.
 */
export const createCheckError = message => Object.assign(new Error(message), { isCheckError: true });

/**
 * Loads the script of Turnstile once, whichever page asks for it first.
 *
 * @returns {Promise<Object>} The `turnstile` API of the script, or a rejection with a check error
 *   when the script fails to load.
 */
export const loadTurnstile = () => new Promise((resolve, reject) => {
  if (window.turnstile) {
    resolve(window.turnstile);
    return;
  }
  const loadedScript = document.querySelector(`script[src="${TURNSTILE_SCRIPT_URL}"]`);
  const script = loadedScript ?? document.createElement('script');
  script.addEventListener('load', () => {
    if (window.turnstile) resolve(window.turnstile);
    else reject(createCheckError('The Turnstile script gave no API'));
  }, { once: true });
  script.addEventListener('error', () => reject(createCheckError('The Turnstile script did not load')), { once: true });
  if (loadedScript) return;
  script.src = TURNSTILE_SCRIPT_URL;
  script.async = true;
  document.head.append(script);
});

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
 * Leaves the site for the sign-in page of a provider. A function of its own, which the tests
 * replace, since jsdom cannot leave a page.
 *
 * @param {string} url - Address of the provider, which `isProviderUrl` accepted.
 */
export const leaveForProvider = (url) => {
  window.location.assign(url);
};
