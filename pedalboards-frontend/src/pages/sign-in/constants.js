// Constants
import { CONTACT_EMAIL } from '../../constants/owner';

/** Name of the page, in the title of the tab. */
export const PAGE_NAME = 'Sign in';

/** Short line above the heading. */
export const EYEBROW_TEXT = 'Your account';

/** Text of the page while a visitor already signed in leaves for the admin, which sent them here */
export const LEAVING_FOR_ADMIN_TEXT = 'Opening the admin…';

/** Lines of the heading, each on its own line on wide screens. */
export const HEADING_LINES = Object.freeze(['Your boards,', 'on every stage.']);

/** What an account gives, listed beside the form. */
export const BENEFITS = Object.freeze([
  'Find your pedalboards and favourites on all your devices.',
  'Share a board on its own page, others can copy it.',
  'Propose a plugin that is missing from the library.'
]);

/** Tick before each benefit, from the design. */
export const CHECK_ICON_PATH = 'M5 12.5l4.5 4.5L19 7.5';

/** Side of the tick, in pixels. */
export const CHECK_ICON_SIZE = 20;
export const CHECK_ICON_VIEW_BOX = '0 0 24 24';


/** Name of the request for a sign-in link, beside those of the providers. */
export const LINK_REQUEST = 'link';

/** Query parameter that the API adds to the sign-in page when a sign-in fails. */
export const ERROR_PARAM = 'error';

/** Errors of a sign-in link that expired or was used, as the API names them. */
export const LINK_ERRORS = Object.freeze(['INVALID_TOKEN', 'EXPIRED_TOKEN']);

/** Error of a sign-in refused to a suspended member, by link, GitHub or Google, as the API names it. */
export const SUSPENDED_ERROR = 'ACCOUNT_SUSPENDED';

/** Messages shown when a sign-in cannot go on. */
export const MESSAGES = Object.freeze({
  INVALID_EMAIL: 'Enter a valid email address, like name@example.com.',
  LINK_EXPIRED: 'This sign-in link has expired or was already used. Ask for a new one below.',
  SIGN_IN_FAILED: 'The sign-in did not go through. Try again, or choose another way below.',
  // Decision P2 of the accounts package, `docs/design/accounts/README.md`
  ACCOUNT_SUSPENDED: `This account is suspended. To know why or to ask for it back, write to ${CONTACT_EMAIL}.`,
  CHECK_FAILED: 'We could not check that you are a person. Reload the page and try again.',
  TOO_MANY_LINKS: 'Too many sign-in links were asked. Wait a few minutes, then try again.',
  UNAVAILABLE: 'Signing in is not available right now. Try again later.',
  NETWORK: 'The request did not go through. Check your connection and try again.'
});

/** HTTP statuses of the API that a message of the page explains. */
export const STATUSES = Object.freeze({
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  SERVICE_UNAVAILABLE: 503
});

/**
 * Shape of an email address that the form sends: some text, an `@`, a domain with a dot, and no
 * space. The API checks it again.
 */
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Script of Cloudflare Turnstile, which checks that the request for a sign-in link comes from a
 * person. The page renders the widget itself, once the script has loaded.
 */
export const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/**
 * Settings of the widget: it runs when asked, on each request for a link. The site key sets the
 * Invisible mode, which shows nothing; were the key moved to the Managed mode, the widget would
 * still show only when a person must answer.
 */
export const TURNSTILE_OPTIONS = Object.freeze({ execution: 'execute', appearance: 'interaction-only' });

/** Longest wait for a token of Turnstile, in milliseconds, before the page gives up. */
export const TURNSTILE_TOKEN_TIMEOUT_MS = 30000;
