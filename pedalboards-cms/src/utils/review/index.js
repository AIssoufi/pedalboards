// Constants
import {
  CHECK_STATUSES,
  NAME_WORD_SEPARATOR,
  PROPOSAL_KINDS,
  REVIEW_STATUSES,
  UNNAMED_AUTHOR,
  UNNAMED_AUTHOR_FIRST_NAME,
  UPDATE_TITLE_START
} from './constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

/**
 * A proposal, as the review routes of the API give it.
 *
 * @typedef {Object} ReviewedProposal
 * @property {string} id - Id of the proposal.
 * @property {string} kind - One of PROPOSAL_KINDS.
 * @property {string} pluginId - Id of its plugin, on the site or once published.
 * @property {Object} fields - Proposed fields: every field of a new plugin, the changed ones of an
 *   update.
 * @property {boolean} hasImage - Whether it proposes a picture.
 * @property {string} status - One of REVIEW_STATUSES.
 * @property {string | null} note - Note of the owner.
 * @property {string} createdAt - Date it was first sent.
 * @property {string} updatedAt - Date of the version sent last.
 * @property {string | null} decidedAt - Date of the last decision.
 * @property {{ id: string, name: string, role: string, status: string, pluginCount?: number }} author
 *   - Who proposed it.
 */

/**
 * Reads the status of a review queue tab, from the address of the page.
 *
 * @param {unknown} value - Status asked for.
 * @returns {string} The status, or `pending` for anything else.
 * @example
 * readReviewStatus('approved'); // 'approved'
 * readReviewStatus('lost'); // 'pending'
 */
export const readReviewStatus = (value) => {
  const isStatus = Object.values(REVIEW_STATUSES).includes(value);

  return isStatus ? value : REVIEW_STATUSES.pending;
};

/**
 * Reads the name of a plugin from fields, such as the proposed ones.
 *
 * @param {unknown} fields - Fields of a plugin.
 * @returns {string} Its label, else its name, else an empty text.
 */
const readPluginName = fields => [fields?.label, fields?.name].find(isNonBlankText)?.trim() ?? '';

/**
 * Gives the title of a proposal: the name of a new plugin, or "Changes to" the name of the plugin
 * on the site for an update.
 *
 * @param {Object} params
 * @param {Partial<ReviewedProposal> | null} [params.submission] - The proposal.
 * @param {Object | null} [params.plugin] - Its plugin on the site, for an update.
 * @returns {string} The title, with the id of the plugin when no name is known.
 * @example
 * toProposalTitle({ submission: { kind: 'update', pluginId: 'gate' }, plugin: { name: 'Gate' } });
 * // 'Changes to Gate'
 */
export const toProposalTitle = ({ submission = null, plugin = null } = {}) => {
  const isUpdate = submission?.kind === PROPOSAL_KINDS.update;
  const pluginId = isNonBlankText(submission?.pluginId) ? submission.pluginId : '';
  const name = (isUpdate && readPluginName(plugin)) || readPluginName(submission?.fields) || pluginId;

  return isUpdate ? `${UPDATE_TITLE_START}${name}` : name;
};

/**
 * Gives the name of the author of a proposal.
 *
 * @param {unknown} author - Author, as the API gives it.
 * @returns {string} The name, or "A member" for an account without one.
 */
export const toAuthorName = author => (isNonBlankText(author?.name) ? author.name.trim() : UNNAMED_AUTHOR);

/**
 * Gives the first name of the author of a proposal, as the decision texts call them.
 *
 * @param {unknown} author - Author, as the API gives it.
 * @returns {string} The first word of the name, or "the author" for an account without one.
 * @example
 * toAuthorFirstName({ name: 'Léa Martin' }); // 'Léa'
 */
export const toAuthorFirstName = author => (
  isNonBlankText(author?.name) ? author.name.trim().split(NAME_WORD_SEPARATOR)[0] : UNNAMED_AUTHOR_FIRST_NAME
);

/**
 * Counts the automatic checks that failed.
 *
 * @param {unknown} checks - Checks, as the API gives them.
 * @returns {number} The count, 0 without a list.
 */
export const countFailedChecks = checks => (
  Array.isArray(checks) ? checks.filter(check => check?.status === CHECK_STATUSES.fail).length : 0
);
