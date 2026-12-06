// Constants
import {
  PROPOSAL_KINDS, PROPOSAL_SUBTITLES, PROPOSE_TITLE, SENDING_TEXT, SENT_EMAIL_TEXT, SUBMIT_TEXTS
} from './constants';

// Utils
import { getPluginTitle } from 'pedalboards-frontend/src/utils/plugin-title';
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toSaveStatus } from '../plugin-form/utils';

/**
 * How the form of a proposal behaves.
 *
 * @typedef {Object} ProposalSetup
 * @property {boolean} isUpdate - Whether it changes a live plugin, rather than proposing one.
 * @property {boolean} isFirstSend - Whether it makes a proposal, rather than sending one again.
 * @property {boolean} isNewForm - Whether it starts empty: a new plugin sent for the first time,
 *   which needs its picture.
 * @property {string} fixedPluginId - Id of the live plugin that it changes, or an empty text for a
 *   new plugin, whose id follows its name.
 * @property {string} pluginTitle - Title of the plugin, or an empty text for a new form.
 * @property {string} title - Title of the form, or an empty text for the default "Edit" title.
 * @property {string} subtitle - What happens once the form is sent.
 * @property {string} submitText - Text of its button.
 */

/**
 * Tells whether a value is an object of the answer.
 *
 * @param {unknown} value - Value.
 * @returns {boolean} Whether it is a plain object.
 */
const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Gives the kind of the proposal of the form: the kind of the proposal sent again, else an update
 * when the form starts from a live plugin, else a new plugin.
 *
 * @param {Object} params
 * @param {unknown} params.plugin - Values the form starts from.
 * @param {unknown} params.submission - Proposal sent again.
 * @returns {string} One of PROPOSAL_KINDS.
 */
const toProposalKind = ({ plugin, submission }) => {
  if (isPlainObject(submission)) {
    return submission.kind === PROPOSAL_KINDS.update ? PROPOSAL_KINDS.update : PROPOSAL_KINDS.new;
  }
  return isPlainObject(plugin) && isNonBlankText(plugin._id) ? PROPOSAL_KINDS.update : PROPOSAL_KINDS.new;
};

/**
 * Gives the id of the live plugin that an update changes.
 *
 * @param {Object} params
 * @param {unknown} params.plugin - Values the form starts from.
 * @param {unknown} params.submission - Proposal sent again.
 * @returns {string} The id, or an empty text.
 */
const toUpdatedPluginId = ({ plugin, submission }) => {
  const id = isPlainObject(submission) ? submission.pluginId : plugin?._id;

  return isNonBlankText(id) ? id : '';
};

/**
 * Works out how the form of a proposal behaves, from the values it starts from and the proposal
 * it sends again, if any.
 *
 * @param {Object} [params]
 * @param {unknown} [params.plugin] - Values the form starts from: a live plugin, or a proposal
 *   with its fields.
 * @param {unknown} [params.submission] - Proposal sent again.
 * @returns {ProposalSetup} The setup.
 */
export const toProposalSetup = ({ plugin = null, submission = null } = {}) => {
  const kind = toProposalKind({ plugin, submission });
  const isUpdate = kind === PROPOSAL_KINDS.update;
  const isFirstSend = !isPlainObject(submission);
  const isNewForm = isFirstSend && !isUpdate;

  return {
    isUpdate,
    isFirstSend,
    isNewForm,
    fixedPluginId: isUpdate ? toUpdatedPluginId({ plugin, submission }) : '',
    pluginTitle: isNewForm ? '' : getPluginTitle(plugin),
    title: isNewForm ? PROPOSE_TITLE : '',
    subtitle: PROPOSAL_SUBTITLES[kind],
    submitText: SUBMIT_TEXTS[kind]
  };
};

/**
 * Gives the status of the bar at the bottom of the form: what is sent, the problems to fix, or
 * whether a field changed. A proposal is never "saved": until it is sent, the bar tells which
 * fields are required.
 *
 * @param {Object} [params]
 * @param {number} [params.problemCount=0] - Number of problems of the form.
 * @param {boolean} [params.hasTried=false] - Whether the member tried to send it.
 * @param {boolean} [params.isDirty=false] - Whether a field changed.
 * @param {boolean} [params.isSending=false] - Whether it is being sent.
 * @returns {string} The status.
 */
export const toSendStatus = ({
  problemCount = 0, hasTried = false, isDirty = false, isSending = false
} = {}) => {
  if (isSending === true) return SENDING_TEXT;

  return toSaveStatus({
    problemCount, hasTried, isDirty, isNew: true
  });
};

/**
 * Gives the message of the toast once a proposal is sent, which tells that an email follows the
 * answer of the owner.
 *
 * @param {unknown} name - Shown name of the plugin.
 * @returns {string} The message.
 */
export const toSentMessage = name => `${isNonBlankText(name) ? name.trim() : 'The plugin'} sent for review. ${SENT_EMAIL_TEXT}`;
