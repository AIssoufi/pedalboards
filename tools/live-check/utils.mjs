// Pure helpers of the live check: what the body of an answer must hold, and how a result reads

import { BODY, ERROR_EXCERPT_LENGTH_CHARS } from './constants.mjs';

/** A `<title>` element, with or without attributes, that holds some text. */
const HTML_TITLE_PATTERN = /<title\b[^>]*>[^<]*[^\s<][^<]*<\/title>/i;

/** Run of white space that an excerpt folds into one space. */
const WHITE_SPACE_PATTERN = /\s+/g;

/** What an excerpt of an empty body reads. */
const EMPTY_BODY_EXCERPT = '(empty body)';

/**
 * Reads a text as JSON.
 *
 * @param {string | null | undefined} text - Body of an answer.
 * @returns {unknown} The parsed value, undefined when the text is missing or not JSON.
 * @example
 * parseJson('{"data":50}'); // { data: 50 }
 * parseJson('<!DOCTYPE html>'); // undefined
 */
export const parseJson = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * Tells whether a value is an object, neither null nor an array.
 *
 * @param {unknown} value - Any value.
 * @returns {boolean} True for an object such as a parsed JSON object.
 */
const isPlainObject = (value) => {
  const isObject = typeof value === 'object' && value !== null;

  return isObject && !Array.isArray(value);
};

/**
 * Reads the `data` field of a JSON answer of the API, which wraps each result as `{ msg, data }`.
 *
 * @param {string | null | undefined} text - Body of the answer.
 * @returns {unknown} The `data` field, undefined when the body is not a JSON object.
 */
const readData = (text) => {
  const json = parseJson(text);

  return isPlainObject(json) ? json.data : undefined;
};

/**
 * Tells whether a value is a number above 0, such as the number of plugins.
 *
 * @param {unknown} value - Any value.
 * @returns {boolean} False for 0, a negative number or a number written as a string.
 */
const isPositiveNumber = value => typeof value === 'number' && value > 0;

/**
 * @typedef {Object} BodyCheck
 * @property {string} label - What the body must hold, as the results name it.
 * @property {(text: string) => boolean} test - Tells whether a body holds it.
 */

/**
 * The check of each expectation of BODY.
 *
 * @type {Readonly<Record<string, BodyCheck>>}
 */
const BODY_CHECKS = Object.freeze({
  [BODY.HTML_TITLE]: {
    label: 'an HTML page with a <title>',
    test: text => HTML_TITLE_PATTERN.test(text),
  },
  [BODY.DATA_ARRAY]: {
    label: 'JSON whose data is an array',
    test: text => Array.isArray(readData(text)),
  },
  [BODY.POSITIVE_COUNT]: {
    label: 'JSON whose data is a number above 0',
    test: text => isPositiveNumber(readData(text)),
  },
  [BODY.DATA_OBJECT]: {
    label: 'JSON whose data is an object',
    test: text => isPlainObject(readData(text)),
  },
});

/**
 * Tells whether a name is one of the expectations of BODY.
 *
 * @param {unknown} name - Value of the `body` field of a check.
 * @returns {boolean} True when the live check knows how to test that body.
 */
export const isKnownBody = name => Object.hasOwn(BODY_CHECKS, String(name));

/**
 * Shortens a body to quote it in a failure: white space folded, at most
 * ERROR_EXCERPT_LENGTH_CHARS characters.
 *
 * @param {string | null | undefined} text - Body of the answer.
 * @returns {string} The excerpt, or a note that the body is empty.
 * @example
 * formatExcerpt('error code:\n 1101'); // 'error code: 1101'
 */
export const formatExcerpt = (text) => {
  const folded = String(text ?? '').replace(WHITE_SPACE_PATTERN, ' ').trim();

  return folded === '' ? EMPTY_BODY_EXCERPT : folded.slice(0, ERROR_EXCERPT_LENGTH_CHARS);
};

/**
 * Says what a check expects, for the line of a check that passed.
 *
 * @param {import('./constants.mjs').LiveCheck} check - The check.
 * @returns {string} The status, then what the body holds when the check reads it.
 * @example
 * describeExpectation({ route: '/', status: 200, body: BODY.HTML_TITLE });
 * // 'HTTP 200 and an HTML page with a <title>'
 */
export const describeExpectation = ({ status, body }) => {
  const bodyCheck = isKnownBody(body) ? BODY_CHECKS[body] : undefined;

  return bodyCheck ? `HTTP ${status} and ${bodyCheck.label}` : `HTTP ${status}`;
};

/**
 * @typedef {Object} FindProblemParams
 * @property {import('./constants.mjs').LiveCheck} check - The check the answer must pass.
 * @property {number} status - HTTP status of the answer.
 * @property {string} [body] - Body of the answer.
 */

/**
 * Compares an answer with what its check expects.
 *
 * @param {FindProblemParams} params
 * @returns {string | null} What is wrong with the answer, or null when it passes the check.
 * @example
 * findProblem({ check: { route: '/x', status: 404 }, status: 200, body: 'ok' });
 * // 'expected HTTP 404, got HTTP 200: ok'
 */
export const findProblem = ({ check, status, body }) => {
  if (status !== check.status) {
    return `expected HTTP ${check.status}, got HTTP ${status}: ${formatExcerpt(body)}`;
  }

  const readsStatusOnly = check.body === undefined;

  if (readsStatusOnly) return null;

  if (!isKnownBody(check.body)) {
    return `unknown body expectation "${check.body}" in the checks`;
  }

  const { label, test } = BODY_CHECKS[check.body];

  return test(String(body ?? '')) ? null : `expected ${label}, got: ${formatExcerpt(body)}`;
};

/**
 * Says why a request got no answer. `fetch` rejects with a bare "fetch failed" whose cause names
 * the network error, such as a refused connection or an unknown host.
 *
 * @param {unknown} error - Rejection of `fetch` or of the reading of the body.
 * @returns {string} The message of the error, followed by the one of its cause when it has one.
 * @example
 * describeRequestError(new TypeError('fetch failed', { cause: new Error('ECONNREFUSED') }));
 * // 'fetch failed (ECONNREFUSED)'
 */
export const describeRequestError = (error) => {
  const message = error instanceof Error ? error.message : String(error);
  const cause = error instanceof Error ? error.cause : undefined;

  return cause instanceof Error ? `${message} (${cause.message})` : message;
};

/**
 * @typedef {Object} CheckResult
 * @property {import('./constants.mjs').LiveCheck} check - The check.
 * @property {string} url - Address the check requested.
 * @property {string | null} problem - What was wrong with the last answer, null when it passed.
 */

/**
 * Writes the line of a check in the output of the live check.
 *
 * @param {CheckResult} result - Result of the check.
 * @returns {string} `ok` or `FAIL`, the route, then what passed or what was wrong.
 * @example
 * formatResult({ check: { route: '/x', status: 404 }, url: 'https://a.b/x', problem: null });
 * // 'ok    GET /x: HTTP 404'
 */
export const formatResult = ({ check, problem }) => {
  const hasPassed = problem === null;

  return hasPassed
    ? `ok    GET ${check.route}: ${describeExpectation(check)}`
    : `FAIL  GET ${check.route}: ${problem}`;
};
