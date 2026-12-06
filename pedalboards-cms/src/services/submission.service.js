// Helpers
import { RequestHelper } from '../helpers';

// Utils
import { Env } from '../utils';
import { isUsablePluginId } from './utils';

// Constants
import {
  MISSING_SUBMISSION_ID_MESSAGE,
  SUBMISSION_IMAGE_PATH_END,
  SUBMISSIONS_API_PATH
} from './constants';

/**
 * Calls the routes of the proposals of the signed-in member, under /api/me/submissions: a member
 * or an author proposes plugins, and changes to their own, which the owner reviews.
 */
class SubmissionService {
  constructor() {
    // Without an address, as in production, the admin calls the API on its own origin
    this.url = Env.get('core_service') || window.location.origin;
  }

  /**
   * Builds the address of a proposal, its id encoded.
   * @param {string} id id of the proposal
   * @returns {string} the address of the proposal, under /api/me/submissions
   * @throws {Error} when the id cannot be the one of a proposal
   */
  buildSubmissionUrl(id) {
    if (!isUsablePluginId(id)) throw new Error(MISSING_SUBMISSION_ID_MESSAGE);

    return `${this.url}${SUBMISSIONS_API_PATH}/${encodeURIComponent(id)}`;
  }

  /**
   * Builds the address of the proposed picture of a proposal, which the API serves to its author.
   * @param {string} id id of the proposal
   * @returns {string} the address of the picture, or an empty text without a usable id
   */
  buildImageUrl(id) {
    if (!isUsablePluginId(id)) return '';

    return `${this.buildSubmissionUrl(id)}${SUBMISSION_IMAGE_PATH_END}`;
  }

  /**
   * Loads the plugins credited to the member, and their proposals that are not approved.
   * @returns {Promise<Object>} the answer of the service, with `{ plugins, submissions }` in `data`
   */
  async getMyPlugins() {
    return RequestHelper.get(`${this.url}${SUBMISSIONS_API_PATH}`);
  }

  /**
   * Sends a proposal for review: a new plugin, or changes to a plugin of the member when the form
   * holds its `pluginId`.
   * @param {FormData} formData the plugin form
   * @returns {Promise<Object>} the answer of the service, with the proposal in `data`
   */
  async propose(formData) {
    return RequestHelper.post({ url: `${this.url}${SUBMISSIONS_API_PATH}`, body: formData });
  }

  /**
   * Sends a proposal again for review, corrected.
   * @param {Object} params
   * @param {string} params.id id of the proposal
   * @param {FormData} params.formData the plugin form
   * @returns {Promise<Object>} the answer of the service, with the proposal in `data`
   */
  async resend(params) {
    const { id, formData } = params || {};

    return RequestHelper.put({ url: this.buildSubmissionUrl(id), body: formData });
  }

  /**
   * Withdraws a proposal in review, or clears an answered one, with its picture.
   * @param {string} id id of the proposal
   * @returns {Promise<Object>} the answer of the service
   */
  async withdraw(id) {
    return RequestHelper.remove(this.buildSubmissionUrl(id));
  }
}

export default new SubmissionService();
