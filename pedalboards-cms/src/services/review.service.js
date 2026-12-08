// Helpers
import { RequestHelper } from '../helpers';

// Utils
import { Env } from '../utils';
import { toImageSizeFields } from '../utils/image-copies';
import { isUsablePluginId } from './utils';

// Constants
import {
  DECISION_PATH_END,
  MISSING_SUBMISSION_ID_MESSAGE,
  REVIEW_API_PATH,
  REVIEW_COUNTS_PATH_END,
  SUBMISSION_IMAGE_PATH_END
} from './constants';
import { READ_OPTIONS } from '../helpers/constants';

/**
 * A decision of the owner on a proposal.
 *
 * @typedef {Object} Decision
 * @property {string} id - Id of the proposal.
 * @property {'approve' | 'ask_changes' | 'reject'} decision - What the owner decided.
 * @property {string} [note] - Their note, which asking for changes and rejecting need.
 * @property {string} updatedAt - Date of the version of the proposal that they reviewed.
 * @property {boolean} [hasImage] - Whether the proposal holds a picture, whose copies an approval
 *   makes first.
 * @property {Array<import('../utils/image-copies').ImageCopy>} [imageCopies] - Copies of the
 *   picture approved, sent with the decision (decision 0021).
 * @property {import('../utils/image-copies').ImageSize | null} [imageSize] - Size of the picture
 *   approved, sent with the decision as `imageWidth` and `imageHeight` (#388).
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
   * Loads the proposed picture of a proposal, to make its copies before approving it.
   * @param {string} id id of the proposal
   * @returns {Promise<Blob|null>} the picture, or null when the proposal has none or it does not
   *   load
   */
  async getImage(id) {
    const url = this.buildImageUrl(id);
    if (url === '') return null;

    try {
      const response = await fetch(url, READ_OPTIONS);

      return response?.ok ? await response.blob() : null;
    } catch {
      return null;
    }
  }

  /**
   * Sends a decision on a proposal: as JSON, or as a form with the copies of the approved picture
   * when there are some. The size of the approved picture, when known, goes with either.
   * @param {Decision} params the decision
   * @returns {Promise<Object>} the answer of the service, with `{ submission, nextId }` in `data`
   */
  async decide(params) {
    const {
      id, decision, note, updatedAt, imageCopies, imageSize
    } = params || {};
    const url = `${this.buildReviewUrl(id)}${DECISION_PATH_END}`;
    const copies = Array.isArray(imageCopies) ? imageCopies : [];
    const sizeFields = toImageSizeFields(imageSize);
    if (copies.length === 0) {
      return RequestHelper.sendJson({
        url, json: { decision, note, updatedAt, ...sizeFields }
      });
    }

    const body = new FormData();
    Object.entries({ decision, note, updatedAt })
      .filter(([, value]) => typeof value === 'string')
      .forEach(([field, value]) => body.append(field, value));
    copies.forEach(({ field, file }) => body.append(field, file));
    Object.entries(sizeFields).forEach(([field, value]) => body.append(field, String(value)));

    return RequestHelper.post({ url, body });
  }
}

export default new ReviewService();
