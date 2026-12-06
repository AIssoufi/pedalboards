// Helpers
import { RequestHelper } from '../helpers';

// Constants
import { REVIEW_COUNTS_PATH } from './constants';

/**
 * Count of the proposals of each status, as the API gives it.
 *
 * @typedef {Object} ReviewCounts
 * @property {number} pending - Proposals waiting for a decision.
 * @property {number} changes_requested - Proposals sent back to their author.
 * @property {number} approved - Proposals approved.
 * @property {number} rejected - Proposals rejected.
 */

/**
 * Reads the count of the proposals of each status, which only the owner can read.
 *
 * @returns {Promise<ReviewCounts | undefined>} The counts, or a rejection with a RequestError for
 *   anyone else or when the API gives no answer.
 */
const getCounts = () => RequestHelper.get(REVIEW_COUNTS_PATH).then(body => body?.data);

export { getCounts };
