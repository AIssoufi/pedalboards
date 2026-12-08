// Constants of the live check: the site it requests, how it retries, and what each route of the
// site and of the API must answer

/** Address of the live site, whose `/api` routes the Worker of the API serves. */
export const SITE_URL = 'https://pedalboards.issoufi.fr';

/** Attempts of a check before it fails: one try and two retries, as `curl --retry 2`. */
export const ATTEMPTS = 3;

/** Pause between two attempts of a check, so that an outage of a few seconds does not fail it. */
export const RETRY_DELAY_MS = 5000;

/** Longest wait for one answer and its body, so that a host that never answers fails the check. */
export const REQUEST_TIMEOUT_MS = 15000;

/** User-Agent of the requests, which tells them apart from visitors in the logs of Cloudflare. */
export const USER_AGENT = 'pedalboards-live-check';

/** Longest part of an unexpected body that a failure quotes, in characters. */
export const ERROR_EXCERPT_LENGTH_CHARS = 200;

/** What the body of an answer must hold, beyond its status. */
export const BODY = Object.freeze({
  /** An HTML page with a `<title>` that holds some text. */
  HTML_TITLE: 'html-title',
  /** A JSON answer of the API whose `data` is an array. */
  DATA_ARRAY: 'data-array',
  /** A JSON answer of the API whose `data` is a number above 0. */
  POSITIVE_COUNT: 'positive-count',
  /** A JSON answer of the API whose `data` is an object. */
  DATA_OBJECT: 'data-object',
});

/**
 * @typedef {Object} LiveCheck
 * @property {string} route - Path and query of the request, from the root of the site.
 * @property {number} status - HTTP status the route must answer.
 * @property {string} [body] - What the body must hold, one of BODY; the status alone when missing.
 */

/**
 * The checks of the live site: its pages, served by Cloudflare Pages, then the routes of the API,
 * served by the Worker from D1. The API wraps each result as `{ msg, data }`.
 *
 * @type {readonly LiveCheck[]}
 */
export const CHECKS = Object.freeze([
  { route: '/', status: 200, body: BODY.HTML_TITLE },
  { route: '/plugins', status: 200, body: BODY.HTML_TITLE },
  { route: '/plugin/abgate', status: 200, body: BODY.HTML_TITLE },
  { route: '/api/plugins?page=1&pagesize=10', status: 200, body: BODY.DATA_ARRAY },
  { route: '/api/plugins/count', status: 200, body: BODY.POSITIVE_COUNT },
  { route: '/api/plugin/abgate', status: 200, body: BODY.DATA_OBJECT },
  { route: '/api/plugin/does-not-exist', status: 404 },
]);
