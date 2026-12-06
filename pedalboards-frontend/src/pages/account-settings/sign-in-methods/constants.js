// Constants
import { SIGN_IN_PROVIDERS } from '../../../services/constants';

/** GitHub and Google, in their order, as rows of the list. */
export const PROVIDER_ROWS = Object.freeze([
  Object.freeze({ provider: SIGN_IN_PROVIDERS.GITHUB, label: 'GitHub' }),
  Object.freeze({ provider: SIGN_IN_PROVIDERS.GOOGLE, label: 'Google' })
]);

/** Name of a provider that the site does not know, in the messages. */
export const UNKNOWN_PROVIDER_LABEL = 'The account';

/** Texts of the rows. */
export const CONNECTED_TEXT = 'Connected';
// "Connected as @leamartin" for GitHub, "Connected as lea.martin@example.com" for Google, from the
// design of the accounts package (`docs/design/accounts/design-source/site/AccountSettings.dc.html`)
export const CONNECTED_AS_TEXT_START = 'Connected as';
export const GITHUB_LOGIN_PREFIX = '@';
export const NOT_CONNECTED_TEXT = 'Not connected';
export const CONNECT_TEXT = 'Connect';
export const DISCONNECT_TEXT = 'Disconnect';
export const OPENING_TEXT_START = 'Opening';
export const DISCONNECTING_TEXT = 'Disconnecting…';
export const EMAIL_LINK_LABEL = 'Email link';
export const ALWAYS_ON_TEXT = 'Always on';

/** End of the message read out once an account is disconnected, after its provider. */
export const DISCONNECTED_TEXT_END = 'disconnected.';

/** Actions of a row, while one runs. */
export const ACTIONS = Object.freeze({ CONNECT: 'connect', DISCONNECT: 'disconnect' });

/** HTTP status of an unlink that Better Auth refuses, as the session is more than a day old. */
export const STALE_SESSION_STATUS = 403;

/** Errors of a sign-in link that did not work, as the API names them on the way back. */
export const SIGN_IN_LINK_ERRORS = Object.freeze(['INVALID_TOKEN', 'EXPIRED_TOKEN']);

/** Messages of an action that failed. */
export const MESSAGES = Object.freeze({
  CONNECT_FAILED_END: 'could not be opened. Check your connection and try again.',
  DISCONNECT_FAILED: 'Could not disconnect the account. Check your connection and try again.',
  // Decision P6 of the accounts package, `docs/design/accounts/README.md`
  STALE_SESSION: 'For your safety, disconnecting needs a recent sign-in.',
  LINK_FAILED: 'Could not connect the account. Try again.',
  SIGN_IN_AGAIN_FAILED: 'The sign-in did not go through. Try again.',
  SIGN_IN_AGAIN_LINK_EXPIRED: 'This sign-in link has expired or was already used. Try again.'
});

/**
 * Messages of a GitHub or Google account that the API did not link, by the code that it gives in
 * the address of the page it sends the member back to.
 */
export const LINK_ERRORS = Object.freeze({
  email_does_not_match: 'That account uses another email address. Connect one with the address of '
    + 'your Pedalboards account.',
  account_already_linked_to_different_user: 'That account already signs in to another Pedalboards '
    + 'account.'
});

/** Envelope of the email link row, in 24 by 24: its body, then its flap. */
export const MAIL_ICON_PATH = 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm-1 2 9 6 9-6';
export const MAIL_ICON_SIZE = 18;
export const MAIL_ICON_VIEW_BOX = '0 0 24 24';
