/** Message of a request that never reached the service, shown to the user */
const NETWORK_ERROR_MESSAGE = 'The plugin service is not responding';

/** Start of the message of a failed response that has none of its own, shown with its status */
const RESPONSE_ERROR_MESSAGE = 'The request failed';

/** Statuses of a gateway that could not reach the API, or of an API that is down */
const UNREACHABLE_STATUSES = Object.freeze([502, 503, 504]);

/** Method of a request sent without one */
const DEFAULT_METHOD = 'GET';

/** Origin that a relative address of a request reads against, outside of a browser */
const FALLBACK_ORIGIN = 'http://localhost';

export {
  DEFAULT_METHOD,
  FALLBACK_ORIGIN,
  NETWORK_ERROR_MESSAGE,
  RESPONSE_ERROR_MESSAGE,
  UNREACHABLE_STATUSES
};
