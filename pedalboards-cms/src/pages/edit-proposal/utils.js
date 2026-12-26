// Services
import { SubmissionService } from '../../services';

// Constants
import { OPEN_PROPOSAL_STATUSES, PROPOSAL_KINDS } from '../../components/proposal-form/constants';

// Utils
import { pickPictureUrl } from '../../utils/plugin-picture-url';

/**
 * An open proposal, with the values its form starts from.
 *
 * @typedef {Object} OpenProposal
 * @property {Object} submission - The proposal.
 * @property {Object} plugin - Its fields, over the live plugin for an update.
 * @property {Object | null} livePlugin - The live plugin that an update changes; null for a new
 *   plugin.
 * @property {string} pictureUrl - Its proposed picture, else the picture of the live plugin.
 */

/**
 * Tells whether a value is an object of the answer.
 *
 * @param {unknown} value - Value.
 * @returns {boolean} Whether it is a plain object.
 */
const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Finds an open proposal of the member and the values its form starts from: the proposed fields
 * of a new plugin, or the live plugin with the proposed changes over it. An update whose plugin the
 * member no longer has cannot be sent again, so it is not found.
 *
 * @param {Object} params
 * @param {unknown} params.plugins - Plugins credited to the member.
 * @param {unknown} params.submissions - Their proposals that are not approved.
 * @param {unknown} params.id - Id of the proposal, from the address.
 * @returns {OpenProposal | null} The proposal, or null.
 */
export const findOpenProposal = ({ plugins, submissions, id }) => {
  const submission = (Array.isArray(submissions) ? submissions : []).find(item => (
    isPlainObject(item) && item.id === id && OPEN_PROPOSAL_STATUSES.includes(item.status)
  ));
  if (!submission) return null;

  const fields = isPlainObject(submission.fields) ? submission.fields : {};
  const isUpdate = submission.kind === PROPOSAL_KINDS.update;
  const livePlugin = isUpdate
    ? (Array.isArray(plugins) ? plugins : []).find(plugin => plugin?._id === submission.pluginId)
    : null;
  if (isUpdate && !livePlugin) return null;

  return {
    submission,
    plugin: { ...livePlugin, ...fields },
    livePlugin,
    pictureUrl: submission.hasImage === true
      ? SubmissionService.buildImageUrl(submission.id)
      : pickPictureUrl(livePlugin)
  };
};
