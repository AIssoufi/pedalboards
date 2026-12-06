// Constants
import {
  MESSAGES, OPENING_TEXT_START, PROVIDER_METHODS, SENDING_TEXT, SIGN_IN_AGAIN_TEXT, SIGN_IN_METHODS,
  TOO_MANY_REQUESTS_STATUS
} from './constants';

/**
 * Gives the method that signs the member in again: the one of their session, or the link of a
 * sign-in email, which every account has, when the API does not know it.
 *
 * @param {unknown} signInMethod - How the session was opened, as `GET /api/me` gives it.
 * @returns {string} One of SIGN_IN_METHODS.
 * @example
 * toFreshSignInMethod('google'); // 'google'
 * toFreshSignInMethod(null); // 'email'
 */
export const toFreshSignInMethod = signInMethod => (
  PROVIDER_METHODS.includes(signInMethod) ? signInMethod : SIGN_IN_METHODS.EMAIL
);

/**
 * Tells whether a method leaves the site for a provider.
 *
 * @param {string} method - One of SIGN_IN_METHODS.
 * @returns {boolean} Whether it is GitHub or Google.
 */
export const isProviderMethod = method => PROVIDER_METHODS.includes(method);

/**
 * Gives the text of the button: its action, or what runs.
 *
 * @param {Object} params
 * @param {boolean} params.isOpening - Whether the page leaves for the provider.
 * @param {boolean} params.isSending - Whether the link is being sent.
 * @param {string} params.providerLabel - Name of the provider, such as GitHub.
 * @returns {string} The text.
 * @example
 * toSignInAgainText({ isOpening: true, isSending: false, providerLabel: 'GitHub' }); // 'Opening GitHub…'
 */
export const toSignInAgainText = ({ isOpening, isSending, providerLabel }) => {
  if (isOpening) return `${OPENING_TEXT_START} ${providerLabel}…`;
  return isSending ? SENDING_TEXT : SIGN_IN_AGAIN_TEXT;
};

/**
 * Gives the message of a sign-in link that could not be sent.
 *
 * @param {{ status?: number, isCheckError?: boolean } | undefined} error - Error of the request, a
 *   `RequestError`, or of the Turnstile check.
 * @returns {string} The message.
 */
export const toSendErrorMessage = (error) => {
  if (error?.isCheckError) return MESSAGES.CHECK_FAILED;
  return error?.status === TOO_MANY_REQUESTS_STATUS ? MESSAGES.TOO_MANY_LINKS : MESSAGES.SEND_FAILED;
};
