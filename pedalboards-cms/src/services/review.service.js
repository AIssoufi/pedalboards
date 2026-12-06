// Helpers
import { RequestHelper } from '../helpers';

// Utils
import { Env } from '../utils';
import { isUsablePluginId } from './utils';

// Constants
import {
  DECISION_PATH_END,
  MISSING_SUBMISSION_ID_MESSAGE,
  REVIEW_API_PATH,
  REVIEW_COUNTS_PATH_END,
  SUBMISSION_IMAGE_PATH_END
} from './constants';

/**
 * A decision of the owner on a proposal.
 *
 * @typedef {Object} Decision
 * @property {string} id - Id of the proposal.
 * @property {'approve' | 'ask_changes' | 'reject'} decision - What the owner decided.
 * @property {string} [note] - Their note, which asking for changes and rejecting need.
 * @property {string} updatedAt - Date of the version of the proposal that they reviewed.
 */

/**
 * Calls the routes of the review of the proposals, under /api/admin/submissions, which the owner
 * alone may call.
 */
class ReviewService {
  constructor() {
    // Without an address, as in production, the admin calls the API on its own origin
    this.url = Env.get('core_service') || window.location.origin;
  }

  /**
   * Builds the address of a proposal, its id encoded.
   * @param {string} id id of the proposal
   * @returns {string} the address of the proposal, under /api/admin/submissions
   * @throws {Error} when the id cannot be the one of a proposal
   */
  buildReviewUrl(id) {
    if (!isUsablePluginId(id)) throw new Error(MISSING_SUBMISSION_ID_MESSAGE);

    return `${this.url}${REVIEW_API_PATH}/${encodeURIComponent(id)}`;
  }

  /**
   * Builds the address of the proposed picture of a proposal, which the API serves to the owner.
   * @param {string} id id of the proposal
   * @returns {string} the address of the picture, or an empty text without a usable id
   */
  buildImageUrl(id) {
    if (!isUsablePluginId(id)) return '';

    return `${this.buildReviewUrl(id)}${SUBMISSION_IMAGE_PATH_END}`;
  }

  /**
   * Loads the counts of the review queue, and the proposals of one tab.
   * @param {string} status the tab: pending, changes_requested, approved or rejected
   * @returns {Promise<Object>} the answer of the service, with `{ counts, submissions }` in `data`
   */
  async getQueue(status) {
    const query = new URLSearchParams({ status: String(status) });

    return RequestHelper.get(`${this.url}${REVIEW_API_PATH}?${query}`);
  }

  /**
   * Loads the counts of the review queue alone.
   * @returns {Promise<Object>} the answer of the service, with the count of each status in `data`
   */
  async getCounts() {
    return RequestHelper.get(`${this.url}${REVIEW_API_PATH}${REVIEW_COUNTS_PATH_END}`);
  }

  /**
   * Loads one proposal, with its plugin, its checks, its author and the next one in the queue.
   * @param {string} id id of the proposal
   * @returns {Promise<Object>} the answer of the service, with `{ submission, plugin, checks, nextId }` in `data`
   */
  async getProposal(id) {
    return RequestHelper.get(this.buildReviewUrl(id));
  }

  /**
   * Sends a decision on a proposal.
   * @param {Decision} params the decision
   * @returns {Promise<Object>} the answer of the service, with `{ submission, nextId }` in `data`
   */
  async decide(params) {
    const {
      id, decision, note, updatedAt
    } = params || {};

    return RequestHelper.sendJson({
      url: `${this.buildReviewUrl(id)}${DECISION_PATH_END}`,
      json: { decision, note, updatedAt }
    });
  }
}

export default new ReviewService();
