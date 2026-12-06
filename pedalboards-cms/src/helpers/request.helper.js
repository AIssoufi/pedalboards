// Utils
import { isNonEmptyText } from '../utils/text';

// Constants
import {
  DEFAULT_JSON_METHOD,
  DEFAULT_METHOD,
  FALLBACK_ORIGIN,
  JSON_HEADERS,
  NETWORK_ERROR_MESSAGE,
  READ_OPTIONS,
  RESPONSE_ERROR_MESSAGE,
  UNREACHABLE_STATUSES
} from './constants';

/**
 * @typedef {object} RequestLine
 * @property {string} method - Method of the request, such as GET.
 * @property {string} path - Path of its address, such as /api/plugins.
 */

/**
 * @typedef {object} RequestFailure
 * @property {string} message - Message to show: the one of the API, or why it failed.
 * @property {boolean} isUnreachable - Whether the API gave no answer, or a gateway said it is
 *   down (502, 503 or 504), rather than refusing the request.
 * @property {string} detail - The failed request, such as "GET /api/plugins failed, status 503",
 *   or an empty text when the error does not say it.
 */

/**
 * Reads the method and the path of a request, to tell which one failed.
 * @param {Object} params
 * @param {string|URL} params.url address of the request
 * @param {RequestInit} [params.options] method of the request
 * @returns {RequestLine} the method and the path
 */
const toRequestLine = ({ url, options }) => {
  const origin = globalThis.location?.origin ?? FALLBACK_ORIGIN;
  const method = options?.method ?? DEFAULT_METHOD;

  try {
    return { method, path: new URL(url, origin).pathname };
  } catch {
    return { method, path: String(url) };
  }
};

/**
 * Reads the JSON body of a response, or an empty object when it has none.
 * @param {Response} response response of the service
 * @returns {Promise<Object>} the body
 */
const readBody = response => response.json().catch(() => ({}));

/**
 * Builds the error of a failed response, with the message that the service gives, if any.
 * @param {Object} params
 * @param {Object} params.body body of the response
 * @param {number} params.status HTTP status of the response
 * @param {RequestLine} params.requestLine method and path of the request
 * @returns {Error} the error, with the status in `status` and the request in `requestLine`
 */
const toResponseError = ({ body, status, requestLine }) => {
  const hasMessage = Boolean(body) && isNonEmptyText(body.msg);
  const message = hasMessage ? body.msg : `${RESPONSE_ERROR_MESSAGE} (${status})`;

  return Object.assign(new Error(message), { status, requestLine });
};

/**
 * Gives the body of a response, or throws the error of a failed one.
 * @param {Object} params
 * @param {Response} params.response response of the service
 * @param {RequestLine} params.requestLine method and path of the request
 * @returns {Promise<Object>} the body
 */
const handleResponse = ({ response, requestLine }) => readBody(response).then((body) => {
  if (!response.ok) throw toResponseError({ body, status: response.status, requestLine });

  return body;
});

/**
 * Throws the error of a request that never reached the service.
 * @param {RequestLine} requestLine method and path of the request
 */
const handleNetworkError = (requestLine) => {
  throw Object.assign(new Error(NETWORK_ERROR_MESSAGE), { isNetworkError: true, requestLine });
};

/**
 * Sends a request to the service. The promise rejects with an Error when the address is missing,
 * the request fails or the response is not a 2xx, so that callers show its message.
 * @param {Object|null} [params]
 * @param {string|URL} [params.url] address of the request
 * @param {RequestInit} [params.options] method and body. No content type is set: the browser
 * gives the one of a FormData body, with its boundary
 * @returns {Promise<Object>} the JSON body of the response
 */
const request = (params) => {
  const { url, options } = params || {};

  // Without an address, fetch would request the page itself, or `undefined` next to it
  if (!url) return Promise.reject(new Error(RESPONSE_ERROR_MESSAGE));

  const requestLine = toRequestLine({ url, options });

  return fetch(url, options).then(
    response => handleResponse({ response, requestLine }),
    () => handleNetworkError(requestLine)
  );
};

/**
 * Reads a resource of the service, never from the browser cache.
 * @param {string|URL} url address of the resource
 * @returns {Promise<Object>} the JSON body of the response
 */
const get = url => request({ url, options: READ_OPTIONS });

/**
 * Creates a resource of the service.
 * @param {Object|null} [params]
 * @param {string|URL} [params.url] address of the collection
 * @param {FormData} [params.body] fields of the resource
 * @returns {Promise<Object>} the JSON body of the response
 */
const post = (params) => {
  const { url, body } = params || {};

  return request({ url, options: { method: 'POST', body } });
};

/**
 * Replaces a resource of the service.
 * @param {Object|null} [params]
 * @param {string|URL} [params.url] address of the resource
 * @param {FormData} [params.body] new fields of the resource
 * @returns {Promise<Object>} the JSON body of the response
 */
const put = (params) => {
  const { url, body } = params || {};

  return request({ url, options: { method: 'PUT', body } });
};

/**
 * Deletes a resource of the service.
 * @param {string|URL} url address of the resource
 * @returns {Promise<Object>} the JSON body of the response
 */
const remove = url => request({ url, options: { method: 'DELETE' } });

/**
 * Sends a JSON body to the service, such as a decision on a proposal or a change of a member.
 * @param {Object|null} [params]
 * @param {string|URL} [params.url] address of the resource
 * @param {string} [params.method='POST'] method, such as PATCH
 * @param {unknown} [params.json] body, written as JSON
 * @returns {Promise<Object>} the JSON body of the response
 */
const sendJson = (params) => {
  const { url, method = DEFAULT_JSON_METHOD, json } = params || {};

  return request({ url, options: { method, headers: JSON_HEADERS, body: JSON.stringify(json ?? {}) } });
};

/**
 * Gives the message to show for a failed request.
 * @param {Error} [error] error of the request
 * @returns {string} its message, or a generic one when it has none
 * @example
 * readErrorMessage(new Error('Plugin not found')); // 'Plugin not found'
 * readErrorMessage(undefined); // 'The request failed'
 */
const readErrorMessage = (error) => {
  const hasMessage = Boolean(error) && isNonEmptyText(error.message);

  return hasMessage ? error.message : RESPONSE_ERROR_MESSAGE;
};

/**
 * Tells what a failed request means for the page: whether the API is unreachable, and which
 * request failed.
 * @param {unknown} [error] error of the request
 * @returns {RequestFailure} the message, whether the API is unreachable and the failed request
 * @example
 * readRequestFailure(Object.assign(new Error('The request failed (503)'), {
 *   status: 503, requestLine: { method: 'GET', path: '/api/plugins' }
 * }));
 * // { message: 'The request failed (503)', isUnreachable: true,
 * //   detail: 'GET /api/plugins failed, status 503' }
 */
const readRequestFailure = (error) => {
  const isNetworkError = error?.isNetworkError === true;
  const status = error?.status;
  const { method, path } = error?.requestLine ?? {};
  const namesRequest = isNonEmptyText(method) && isNonEmptyText(path);
  const outcome = isNetworkError ? 'no answer' : `status ${status}`;
  const hasOutcome = isNetworkError || Number.isInteger(status);
  const canTellRequest = namesRequest && hasOutcome;

  return {
    message: readErrorMessage(error),
    isUnreachable: isNetworkError || UNREACHABLE_STATUSES.includes(status),
    detail: canTellRequest ? `${method} ${path} failed, ${outcome}` : ''
  };
};

export {
  get,
  post,
  put,
  readErrorMessage,
  readRequestFailure,
  remove,
  sendJson
};
