// Services
import { SubmissionService } from '../../services';

// Constants
import {
  ACTION_TEXTS,
  CARD_STATUSES,
  CHANGED_FIELD_WORDS,
  PICTURE_WORD,
  STATUS_ORDER,
  SUBMISSION_CARD_STATUSES,
  SUBMISSION_KINDS,
  WITHDRAW_TEXTS
} from './constants';

// Utils
import { getPluginTitle } from 'pedalboards-frontend/src/utils/plugin-title';
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toEditProposalPath, toProposeChangesPath } from '../../utils/admin-paths';
import { pickPictureUrl } from '../../utils/plugin-picture-url';
import { formatDay, formatRelativeDay } from '../../utils/relative-day';

/**
 * A plugin credited to the member, as `GET /api/me/submissions` gives it.
 *
 * @typedef {Object} MemberPlugin
 * @property {string} _id - Id of the plugin.
 * @property {string} [name] - Name.
 * @property {string} [label] - Shown name.
 * @property {string} [screenshotUrl] - Picture.
 * @property {string | null} [liveSince] - When its first proposal was approved.
 */

/**
 * A proposal of the member that is not approved, as `GET /api/me/submissions` gives it.
 *
 * @typedef {Object} Submission
 * @property {string} id - Id of the proposal.
 * @property {string} kind - `new` or `update`.
 * @property {string} pluginId - Id of the plugin it creates or changes.
 * @property {Object} fields - Proposed fields: all of them for a new plugin, the changed ones for
 *   an update.
 * @property {boolean} hasImage - Whether it proposes a picture.
 * @property {string} status - `pending`, `changes_requested` or `rejected`.
 * @property {string | null} note - Answer of the owner.
 * @property {string} updatedAt - When it was last sent.
 * @property {string | null} decidedAt - When the owner answered.
 */

/**
 * A card of the page: a plugin, with its open update if any, or a proposal.
 *
 * @typedef {Object} PluginCard
 * @property {string} key - Key of the card in the list.
 * @property {string} name - Shown name.
 * @property {string} pictureUrl - Picture, or an empty text.
 * @property {string} status - One of CARD_STATUSES.
 * @property {string} meta - Sentence that tells where it stands.
 * @property {string} note - Answer of the owner, or an empty text.
 * @property {string} sitePluginId - Id of the live plugin, for its link to the site, or an empty
 *   text.
 * @property {{ text: string, to: string, isPrimary: boolean } | null} action - Main action.
 * @property {{ id: string, name: string, isRejected: boolean, text: string } | null} withdrawal -
 *   Proposal that the card withdraws or deletes.
 */

/**
 * Tells whether a value is an object of the answer, rather than null, an array or a scalar.
 *
 * @param {unknown} value - Value.
 * @returns {boolean} Whether it is.
 */
const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Tells whether a proposal is still open: in review, or sent back for changes.
 *
 * @param {Submission} submission - Proposal.
 * @returns {boolean} Whether its author may still change it.
 */
const isOpen = submission => SUBMISSION_CARD_STATUSES[submission.status] !== CARD_STATUSES.rejected;

/**
 * Tells whether a proposal is an update that is still open.
 *
 * @param {Submission} submission - Proposal.
 * @returns {boolean} Whether it is.
 */
const isOpenUpdate = submission => submission.kind === SUBMISSION_KINDS.update && isOpen(submission);

/**
 * Joins words as a sentence lists them.
 *
 * @param {string[]} words - Words, such as `['name', 'description', 'controls']`.
 * @returns {string} The list, such as `name, description and controls`.
 */
export const joinWords = (words) => {
  if (words.length <= 1) return words.join('');

  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
};

/**
 * Names what an update changes: its fields, then its picture.
 *
 * @param {Partial<Submission>} submission - Proposal.
 * @returns {string} The list, such as `description and controls`, or an empty text.
 */
export const toChangeSummary = (submission) => {
  const fields = isPlainObject(submission?.fields) ? Object.keys(submission.fields) : [];
  const words = fields.map(field => CHANGED_FIELD_WORDS[field]).filter(Boolean);
  if (submission?.hasImage === true) words.push(PICTURE_WORD);

  return joinWords(words);
};

/**
 * Tells since when a plugin is live.
 *
 * @param {Object} params
 * @param {MemberPlugin} params.plugin - Plugin.
 * @param {Date} params.now - Current time.
 * @returns {string} The sentence.
 */
const toLiveMeta = ({ plugin, now }) => {
  const day = formatDay({ date: plugin.liveSince, now });

  return day ? `Live since ${day}.` : 'Live on the site.';
};

/**
 * Gives the main action of an open proposal: fix it when the owner asked for changes, else see it.
 *
 * @param {Submission} submission - Open proposal.
 * @returns {{ text: string, to: string, isPrimary: boolean }} The action.
 */
const toProposalAction = (submission) => {
  const isAskedForChanges = SUBMISSION_CARD_STATUSES[submission.status] === CARD_STATUSES.changes;

  return {
    text: isAskedForChanges ? ACTION_TEXTS.fix : ACTION_TEXTS.view,
    to: toEditProposalPath(submission.id),
    isPrimary: isAskedForChanges
  };
};

/**
 * Gives the proposal that a card withdraws, or deletes once rejected.
 *
 * @param {Object} params
 * @param {Submission} params.submission - Proposal.
 * @param {string} params.name - Shown name of its plugin.
 * @returns {{ id: string, name: string, isRejected: boolean, text: string }} The withdrawal.
 */
const toWithdrawal = ({ submission, name }) => {
  const isRejected = !isOpen(submission);

  return {
    id: submission.id,
    name,
    isRejected,
    text: isRejected ? WITHDRAW_TEXTS.delete : WITHDRAW_TEXTS.withdraw
  };
};

/**
 * Gives the answer of the owner on a proposal.
 *
 * @param {Submission | undefined} submission - Proposal.
 * @returns {string} The note, or an empty text.
 */
const toNote = submission => (isNonBlankText(submission?.note) ? submission.note.trim() : '');

/**
 * Builds the card of a live plugin, with its open update if it has one.
 *
 * @param {Object} params
 * @param {MemberPlugin} params.plugin - Plugin.
 * @param {Submission} [params.update] - Its open update.
 * @param {Date} params.now - Current time.
 * @returns {PluginCard} The card.
 */
const toPluginCard = ({ plugin, update, now }) => {
  const name = getPluginTitle(plugin);
  const card = {
    key: plugin._id,
    name,
    pictureUrl: pickPictureUrl(plugin),
    sitePluginId: plugin._id,
    note: toNote(update)
  };

  if (!update) {
    return {
      ...card,
      status: CARD_STATUSES.live,
      meta: toLiveMeta({ plugin, now }),
      action: { text: ACTION_TEXTS.propose, to: toProposeChangesPath(plugin._id), isPrimary: false },
      withdrawal: null
    };
  }

  const summary = toChangeSummary(update);
  const sent = `Update sent ${formatRelativeDay({ date: update.updatedAt, now })}`.trim();
  return {
    ...card,
    status: SUBMISSION_CARD_STATUSES[update.status],
    meta: `${toLiveMeta({ plugin, now })} ${sent}${summary ? `: ${summary}` : ''}.`,
    action: toProposalAction(update),
    withdrawal: toWithdrawal({ submission: update, name })
  };
};

/**
 * Names what a proposal does: a new plugin, or the update of some fields.
 *
 * @param {Submission} submission - Proposal.
 * @returns {string} The subject, such as `New plugin` or `Update of the description`.
 */
const toSubmissionSubject = (submission) => {
  if (submission.kind === SUBMISSION_KINDS.new) return 'New plugin';

  const summary = toChangeSummary(submission);
  return summary ? `Update of the ${summary}` : 'Update';
};

/**
 * Tells where a proposal that is not the open update of a live plugin stands.
 *
 * @param {Object} params
 * @param {Submission} params.submission - Proposal.
 * @param {Date} params.now - Current time.
 * @returns {string} The sentence.
 */
const toSubmissionMeta = ({ submission, now }) => {
  const isRejected = !isOpen(submission);
  const when = isRejected
    ? `answered ${formatRelativeDay({ date: submission.decidedAt, now })}`
    : `sent ${formatRelativeDay({ date: submission.updatedAt, now })}`;

  return `${toSubmissionSubject(submission)}, ${when.trim()}.`;
};

/**
 * Builds the card of a proposal: a new plugin, or an update that is no longer open, or whose
 * plugin the member no longer has.
 *
 * @param {Object} params
 * @param {Submission} params.submission - Proposal.
 * @param {MemberPlugin} [params.plugin] - Live plugin that it changes.
 * @param {Date} params.now - Current time.
 * @returns {PluginCard} The card.
 */
const toSubmissionCard = ({ submission, plugin, now }) => {
  const fields = isPlainObject(submission.fields) ? submission.fields : {};
  const name = plugin ? getPluginTitle(plugin) : getPluginTitle({ name: submission.pluginId, ...fields });
  const livePictureUrl = plugin ? pickPictureUrl(plugin) : '';

  return {
    key: submission.id,
    name,
    pictureUrl: submission.hasImage === true ? SubmissionService.buildImageUrl(submission.id) : livePictureUrl,
    status: SUBMISSION_CARD_STATUSES[submission.status],
    meta: toSubmissionMeta({ submission, now }),
    note: toNote(submission),
    sitePluginId: plugin ? plugin._id : '',
    action: isOpen(submission) ? toProposalAction(submission) : null,
    withdrawal: toWithdrawal({ submission, name })
  };
};

/**
 * Tells whether a plugin of the answer can make a card.
 *
 * @param {unknown} plugin - Plugin.
 * @returns {boolean} Whether it has an id.
 */
const isUsablePlugin = plugin => isPlainObject(plugin) && isNonBlankText(plugin._id);

/**
 * Tells whether a proposal of the answer can make a card.
 *
 * @param {unknown} submission - Proposal.
 * @returns {boolean} Whether it has an id and a known status.
 */
const isUsableSubmission = submission => isPlainObject(submission)
  && isNonBlankText(submission.id)
  && Object.hasOwn(SUBMISSION_CARD_STATUSES, submission.status);

/**
 * Builds the cards of the page: one for each live plugin, which shows its open update, then one
 * for each other proposal. Those that wait for the member come first, the rejected ones last.
 *
 * @param {Object} params
 * @param {unknown} params.plugins - Plugins credited to the member.
 * @param {unknown} params.submissions - Their proposals that are not approved.
 * @param {Date} [params.now] - Current time.
 * @returns {PluginCard[]} The cards.
 */
export const toPluginCards = ({ plugins, submissions, now = new Date() }) => {
  const livePlugins = (Array.isArray(plugins) ? plugins : []).filter(isUsablePlugin);
  const proposals = (Array.isArray(submissions) ? submissions : []).filter(isUsableSubmission);
  const pluginsById = new Map(livePlugins.map(plugin => [plugin._id, plugin]));
  const openUpdates = new Map(proposals
    .filter(submission => isOpenUpdate(submission) && pluginsById.has(submission.pluginId))
    .map(submission => [submission.pluginId, submission]));
  const shownUpdates = new Set(openUpdates.values());

  const pluginCards = livePlugins.map(plugin => toPluginCard({ plugin, update: openUpdates.get(plugin._id), now }));
  const submissionCards = proposals
    .filter(submission => !shownUpdates.has(submission))
    .map(submission => toSubmissionCard({ submission, plugin: pluginsById.get(submission.pluginId), now }));

  // The sort keeps the order of the answer inside a status: the plugins by name, then the proposals
  return [...pluginCards, ...submissionCards]
    .sort((first, second) => STATUS_ORDER.indexOf(first.status) - STATUS_ORDER.indexOf(second.status));
};
