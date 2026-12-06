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

/**
 * GitHub or Google account that the member can sign in with, as Better Auth lists it.
 *
 * @typedef {Object} SignInMethod
 * @property {string} id - Id of the link between the account and the member, which unlinking
 *   names.
 * @property {string} providerId - Its provider, such as `github`.
 * @property {string} accountId - Id of the account at the provider.
 * @property {string | null} [providerLogin] - Its GitHub login or Google address; null or missing
 *   for an account linked before the API kept it, until its next sign-in.
 * @property {string} createdAt - ISO date of the link.
 */

/**
 * Lists the GitHub and Google accounts of the member. The sign-in link to their address needs
 * none, so it is never in the list.
 *
 * @returns {Promise<SignInMethod[]>} The accounts, rejected with a 401 when signed out.
 */
const listSignInMethods = () => RequestHelper.get(`${AUTH_API_PATH}/list-accounts`);

/**
 * Starts the link of a GitHub or Google account to the account of the member: the API gives the
 * page of the provider to send them to, which then sends them back.
 *
 * @param {SignInCallbacks & { provider: string }} params - Provider, such as `github`, and the
 *   pages to come back to, once linked or after a failure.
 * @returns {Promise<{ url: string, redirect: boolean }>} The page of the provider.
 */
const linkSignInMethod = ({ provider, callbackURL, errorCallbackURL }) => RequestHelper.post({
  url: `${AUTH_API_PATH}/link-social`,
  body: { provider, callbackURL, errorCallbackURL }
});

/**
 * Unlinks a GitHub or Google account from the account of the member.
 *
 * @param {string} id - Id of the link, as `listSignInMethods` gives it.
 * @returns {Promise<{ status: boolean }>} The answer of the API once unlinked, rejected with a
 *   403 when the session is more than a day old: the member signs in again first.
 */
const unlinkSignInMethod = id => RequestHelper.post({ url: `${AUTH_API_PATH}/unlink-account`, body: { accountId: id } });

export {
  getSession,
  linkSignInMethod,
  listSignInMethods,
  sendSignInLink,
  signOut,
  startSocialSignIn,
  unlinkSignInMethod
};
