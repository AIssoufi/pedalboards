// Helpers
import { RequestHelper } from '../helpers';

// Constants
import { AUTH_API_PATH, CAPTCHA_HEADER } from './constants';

/**
 * Addresses where the API sends the visitor back after a sign-in: the page they came from, or the
 * sign-in page, to which it adds an `error` parameter, when the sign-in fails.
 *
 * @typedef {Object} SignInCallbacks
 * @property {string} callbackURL - Path of the page to show once signed in, such as `/board`.
 * @property {string} errorCallbackURL - Path of the page to show when the sign-in fails.
 */

/**
 * Client of the sign-in routes of the API (Better Auth, decision 0017), on the origin of the site
 * so that its session cookie stays first party. Each function rejects with a `RequestError` when
 * the request gets no usable answer (see `helpers/request.helper.js`).
 */

/**
 * Reads the session of the visitor.
 *
 * @returns {Promise<{ user: Object, session: Object } | null>} The session and its member, or
 *   null when the visitor is signed out.
 */
const getSession = () => RequestHelper.get(`${AUTH_API_PATH}/get-session`);

/**
 * Starts a sign-in with GitHub or Google.
 *
 * @param {SignInCallbacks & { provider: string }} params - Provider, one of SIGN_IN_PROVIDERS, and
 *   the pages to come back to.
 * @returns {Promise<{ url: string }>} The address of the provider to send the visitor to.
 */
const startSocialSignIn = ({ provider, callbackURL, errorCallbackURL }) => RequestHelper.post({
  url: `${AUTH_API_PATH}/sign-in/social`,
  body: { provider, callbackURL, errorCallbackURL }
});

/**
 * Asks for a sign-in link by email, which works once, for 15 minutes.
 *
 * @param {SignInCallbacks & { email: string, captchaToken?: string }} params - Address to send
 *   the link to, the pages to come back to, and the token of the Turnstile check, when the page
 *   ran one.
 * @returns {Promise<{ status: boolean }>} The answer of the API once the email is sent.
 */
const sendSignInLink = ({
  email, callbackURL, errorCallbackURL, captchaToken
}) => RequestHelper.post({
  url: `${AUTH_API_PATH}/sign-in/magic-link`,
  body: { email, callbackURL, errorCallbackURL },
  headers: captchaToken ? { [CAPTCHA_HEADER]: captchaToken } : {}
});

/**
 * Ends the session of the visitor.
 *
 * @returns {Promise<{ success: boolean }>} The answer of the API once the session is over.
 */
const signOut = () => RequestHelper.post({ url: `${AUTH_API_PATH}/sign-out` });

export {
  getSession,
  sendSignInLink,
  signOut,
  startSocialSignIn
};
