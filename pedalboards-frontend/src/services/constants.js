/** Number of plugins asked on each page when a caller gives none. */
export const DEFAULT_PAGE_SIZE = 10;

/**
 * Answer of an empty list, as the API gives it: what "Favourites only" lists without a favourite,
 * which the API cannot be asked for.
 */
export const EMPTY_PLUGINS_ANSWER = Object.freeze({
  data: Object.freeze([]), count: 0, currentPage: 1, numberPages: 0
});

/**
 * Start of the routes of the sign-in, which the Worker serves on the origin of the site: the
 * development server sends them to the local API (vite.config.js).
 */
export const AUTH_API_PATH = '/api/auth';

/**
 * Start of the routes of the signed-in member (their pedalboards and favourites), which the
 * Worker serves on the origin of the site, as the sign-in.
 */
export const MEMBER_API_PATH = '/api/me';

/**
 * Route of the copy of the data of the member, a JSON file that the browser downloads from a
 * plain link.
 */
export const MEMBER_EXPORT_PATH = `${MEMBER_API_PATH}/export`;

/**
 * Route of the count of the proposals of each status, which the owner reads with their session on
 * the origin of the site: the review queue item of their menu shows the ones waiting.
 */
export const REVIEW_COUNTS_PATH = '/api/admin/submissions/counts';

/**
 * Start of the routes of the public pedalboards that the owner hides, which they call with their
 * session on the origin of the site, from the page of a board.
 */
export const HIDDEN_BOARDS_PATH = '/api/admin/boards';

/** Word that the request to delete the account repeats, as the member typed it to confirm. */
export const DELETE_CONFIRMATION = 'DELETE';

/** Header that carries the token of the Turnstile check of the sign-in link form. */
export const CAPTCHA_HEADER = 'x-captcha-response';

/** Sign-in providers that the API offers, as it names them. */
export const SIGN_IN_PROVIDERS = Object.freeze({ GITHUB: 'github', GOOGLE: 'google' });
