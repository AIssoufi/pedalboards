// Constants
import { ACCOUNT_SETTINGS_PATHNAME } from '../../../../constants/routes';
import { SIGN_IN_PROVIDERS } from '../../../../services/constants';
import { SECTIONS, SIGN_IN_AGAIN_PARAM, SIGN_IN_AGAIN_VALUE } from '../../constants';

/**
 * How the session of the member was opened, as `GET /api/me` gives it: GitHub, Google, or the link
 * of a sign-in email, which also stands for a session opened before the API kept it.
 */
export const SIGN_IN_METHODS = Object.freeze({
  GITHUB: SIGN_IN_PROVIDERS.GITHUB,
  GOOGLE: SIGN_IN_PROVIDERS.GOOGLE,
  EMAIL: 'email'
});

/** The methods that leave the site for a provider. */
export const PROVIDER_METHODS = Object.freeze([SIGN_IN_METHODS.GITHUB, SIGN_IN_METHODS.GOOGLE]);

/** Hash of the Sign-in methods section, where signing in again comes back to. */
const SECTION_HASH = `#${SECTIONS.SIGN_IN_METHODS.id}`;

/**
 * Pages that signing in again comes back to: the Sign-in methods section, with a fresh session, or
 * the same section, marked, with the `error` parameter that the API adds when it fails.
 */
export const SIGN_IN_AGAIN_CALLBACKS = Object.freeze({
  callbackURL: `${ACCOUNT_SETTINGS_PATHNAME}${SECTION_HASH}`,
  errorCallbackURL: `${ACCOUNT_SETTINGS_PATHNAME}?${SIGN_IN_AGAIN_PARAM}=${SIGN_IN_AGAIN_VALUE}${SECTION_HASH}`
});

/** States of signing in again. */
export const FRESH_SIGN_IN_STATUSES = Object.freeze({
  IDLE: 'idle',
  OPENING: 'opening',
  SENDING: 'sending',
  SENT: 'sent'
});

/** Texts of the button: P6 of `docs/decisions/0024-design-decisions-of-the-member-accounts.md`. */
export const SIGN_IN_AGAIN_TEXT = 'Sign in again';
export const OPENING_TEXT_START = 'Opening';
export const SENDING_TEXT = 'Sending the link…';

/** Texts once the link is sent, as the sign-in page words them. */
export const SENT_TITLE = 'Check your inbox';
export const SENT_TEXT_START = 'We sent a sign-in link to';
export const SENT_TEXT_END = 'It works once, for 15 minutes.';

/** HTTP status of a link refused as too many were asked. */
export const TOO_MANY_REQUESTS_STATUS = 429;

/** Messages of a sign-in that could not start. */
export const MESSAGES = Object.freeze({
  OPEN_FAILED_END: 'could not be opened. Check your connection and try again.',
  CHECK_FAILED: 'We could not check that you are a person. Reload the page and try again.',
  TOO_MANY_LINKS: 'Too many sign-in links were asked. Wait a few minutes, then try again.',
  SEND_FAILED: 'The link could not be sent. Check your connection and try again.'
});
