// Constants
import { FIRST_PAGE } from '../../../utils/page/constants';
import {
  MAX_HTTP_STATUS, MIN_HTTP_STATUS, NO_ANSWER_TEXT, PLUGINS_API_PATH, REQUEST_METHOD
} from './constants';

// Utils
import { isPageNumber } from '../../../utils/page';

/**
 * Tells whether a value is an HTTP status.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} True for a whole number from 100 to 599.
 */
const isHttpStatus = value => (
  Number.isInteger(value) && value >= MIN_HTTP_STATUS && value <= MAX_HTTP_STATUS
);

/**
 * Builds the text of the chip that names the failed request of the catalogue: its method, the path
 * of the API with the page asked, and its HTTP status.
 *
 * @param {Object} [params]
 * @param {unknown} [params.page] - Page that the request asked for. Any value that is not a page
 *   number reads as the first page.
 * @param {unknown} [params.status] - HTTP status of the answer, null when none came.
 * @returns {string} The text of the chip.
 * @example
 * buildFailedRequestText({ page: 1, status: 503 }); // 'GET /api/plugins?page=1 failed, status 503'
 * buildFailedRequestText({ page: 2, status: null }); // 'GET /api/plugins?page=2 failed, no answer'
 */
const buildFailedRequestText = ({ page, status } = {}) => {
  const shownPage = isPageNumber(page) ? page : FIRST_PAGE;
  const outcome = isHttpStatus(status) ? `status ${status}` : NO_ANSWER_TEXT;

  return `${REQUEST_METHOD} ${PLUGINS_API_PATH}?page=${shownPage} failed, ${outcome}`;
};

export { buildFailedRequestText };
