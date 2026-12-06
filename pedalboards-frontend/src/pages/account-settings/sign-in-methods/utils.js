// Constants
import {
  ACTIONS,
  CONNECT_TEXT,
  DISCONNECT_TEXT,
  DISCONNECTING_TEXT,
  LINK_ERRORS,
  MESSAGES,
  OPENING_TEXT_START,
  PROVIDER_ROWS,
  SIGN_IN_LINK_ERRORS,
  STALE_SESSION_STATUS,
  UNKNOWN_PROVIDER_LABEL
} from './constants';

/**
 * Finds the GitHub or Google account of the member for a provider.
 *
 * @param {Object} params
 * @param {unknown} params.methods - Their sign-in methods, as the API lists them.
 * @param {string} params.provider - Provider, such as `github`.
 * @returns {Object | null} The account, or null when none is linked.
 * @example
 * findMethod({ methods: [{ id: 'link-1', providerId: 'github' }], provider: 'github' });
 * // { id: 'link-1', providerId: 'github' }
 */
export const findMethod = ({ methods, provider }) => {
  if (!Array.isArray(methods)) return null;
  return methods.find(method => method?.providerId === provider) ?? null;
};

/**
 * Gives the message of a GitHub or Google account that the API did not link, from the code it
 * gives in the address of the page.
 *
 * @param {unknown} code - Value of the `error` parameter, null without one.
 * @returns {string} The message, empty without a code.
 * @example
 * readLinkError('email_does_not_match'); // 'That account uses another email address. …'
 * readLinkError(null); // ''
 */
export const readLinkError = (code) => {
  const hasCode = typeof code === 'string' && code.trim() !== '';
  if (!hasCode) return '';
  return Object.hasOwn(LINK_ERRORS, code) ? LINK_ERRORS[code] : MESSAGES.LINK_FAILED;
};

/**
 * Gives the message of the way back to the settings, from the code that the API gives in the
 * address of the page: a link that failed, or signing in again that failed.
 *
 * @param {Object} params
 * @param {unknown} params.code - Value of the `error` parameter, null without one.
 * @param {boolean} params.isSignInAgain - Whether the member comes back from signing in again.
 * @returns {string} The message, empty without a code.
 * @example
 * readReturnError({ code: 'EXPIRED_TOKEN', isSignInAgain: true });
 * // 'This sign-in link has expired or was already used. Try again.'
 */
export const readReturnError = ({ code, isSignInAgain }) => {
  if (!isSignInAgain) return readLinkError(code);
  const hasCode = typeof code === 'string' && code.trim() !== '';
  if (!hasCode) return '';
  return SIGN_IN_LINK_ERRORS.includes(code) ? MESSAGES.SIGN_IN_AGAIN_LINK_EXPIRED : MESSAGES.SIGN_IN_AGAIN_FAILED;
};

/**
 * Tells whether an account could not be disconnected because the session is too old.
 *
 * @param {{ status?: number } | undefined} error - Error of the request, a `RequestError`.
 * @returns {boolean} Whether the member must sign in again first.
 */
export const isStaleSessionError = error => error?.status === STALE_SESSION_STATUS;

/**
 * Gives the message of an account that could not be disconnected.
 *
 * @param {{ status?: number } | undefined} error - Error of the request, a `RequestError`.
 * @returns {string} The message: sign in again first, or try again.
 */
export const toDisconnectErrorMessage = error => (
  isStaleSessionError(error) ? MESSAGES.STALE_SESSION : MESSAGES.DISCONNECT_FAILED
);

/**
 * Gives the name of a provider, as the rows show it.
 *
 * @param {unknown} provider - Provider, such as `github`.
 * @returns {string} Its name, such as `GitHub`, or "The account" for an unknown provider.
 * @example
 * toProviderLabel('google'); // 'Google'
 */
export const toProviderLabel = provider => PROVIDER_ROWS.find(row => row.provider === provider)?.label ?? UNKNOWN_PROVIDER_LABEL;

/**
 * Gives the text of the button of a provider: its action, or the one that runs.
 *
 * @param {Object} params
 * @param {{ provider: string, action: string } | null} params.busy - Action that runs, if any.
 * @param {string} params.provider - Provider of the row.
 * @param {string} params.label - Its name, such as "GitHub".
 * @param {boolean} params.isLinked - Whether the member linked its account.
 * @returns {string} The text.
 * @example
 * toButtonText({ busy: null, provider: 'github', label: 'GitHub', isLinked: true }); // 'Disconnect'
 * toButtonText({
 *   busy: { provider: 'github', action: 'connect' }, provider: 'github', label: 'GitHub', isLinked: false
 * }); // 'Opening GitHub…'
 */
export const toButtonText = ({
  busy, provider, label, isLinked
}) => {
  const isRunning = busy?.provider === provider;
  if (!isRunning) return isLinked ? DISCONNECT_TEXT : CONNECT_TEXT;
  return busy.action === ACTIONS.CONNECT ? `${OPENING_TEXT_START} ${label}…` : DISCONNECTING_TEXT;
};
