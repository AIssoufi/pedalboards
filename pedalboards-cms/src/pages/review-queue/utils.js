// Services
import { ReviewService } from '../../services';

// Constants
import { CHECK_SUMMARY_TEXTS, REVIEW_LINK_TEXTS } from './constants';
import {
  PROPOSAL_KIND_LABELS, PROPOSAL_KINDS, REVIEW_STATUS_LABELS, REVIEW_STATUS_TONES, REVIEW_STATUSES
} from '../../utils/review/constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toReviewProposalPath } from '../../utils/admin-paths';
import { toChangeSummary } from '../../utils/change-summary';
import { pickPictureUrl } from '../../utils/plugin-picture-url';
import { formatDay, formatRelativeDay } from '../../utils/relative-day';
import { countFailedChecks, toAuthorName, toProposalTitle } from '../../utils/review';

/**
 * A tab of the review queue.
 *
 * @typedef {Object} QueueTab
 * @property {string} status - One of REVIEW_STATUSES.
 * @property {string} label - Its visible name.
 * @property {number} count - How many proposals it holds.
 */

/**
 * A row of the review queue.
 *
 * @typedef {Object} QueueRow
 * @property {string} id - Id of the proposal.
 * @property {string} title - Name of the new plugin, or "Changes to" the plugin.
 * @property {string} kindLabel - "New plugin" or "Update".
 * @property {string} meta - Who sent it, when, and what it holds or what was decided.
 * @property {string} pictureUrl - Proposed picture, else the picture on the site, else empty.
 * @property {{ text: string, isFine: boolean } | null} checks - Summary of the checks.
 * @property {string} status - One of REVIEW_STATUSES.
 * @property {string} statusLabel - Its visible name.
 * @property {string} statusTone - Tone of its pill.
 * @property {{ text: string, to: string }} link - Link to its review.
 */

/** Words of the count of the controls of a new plugin */
const CONTROL_WORDS = Object.freeze({ one: 'control', many: 'controls' });

/** End of a sentence */
const FULL_STOP = '.';

/** Full stops at the end of a text, such as a note */
const TRAILING_FULL_STOPS = /\.+$/;

/**
 * Reads a count of the API.
 *
 * @param {unknown} value - Count.
 * @returns {number} The count, or 0 for anything but a whole number from 0.
 */
const readCount = value => (Number.isInteger(value) && value >= 0 ? value : 0);

/**
 * Gives the tabs of the review queue, with their counts.
 *
 * @param {unknown} counts - Counts by status, as the API gives them.
 * @returns {QueueTab[]} The four tabs, pending first.
 */
export const toQueueTabs = counts => Object.values(REVIEW_STATUSES).map(status => ({
  status,
  label: REVIEW_STATUS_LABELS[status],
  count: readCount(counts?.[status])
}));

/**
 * Starts a text with a capital letter.
 *
 * @param {string} text - Text.
 * @returns {string} The text, its first letter in capital.
 */
const capitalize = text => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/**
 * Ends a text with one full stop.
 *
 * @param {string} text - Text, such as a note that may end with its own.
 * @returns {string} The text with one full stop at its end.
 */
const toSentence = text => `${text.trim().replace(TRAILING_FULL_STOPS, '')}${FULL_STOP}`;

/**
 * Writes what a pending proposal holds: the changed fields of an update, or the count of the
 * controls of a new plugin.
 *
 * @param {Object} submission - The proposal.
 * @returns {string} The sentence, or an empty text.
 */
const toContentSentence = (submission) => {
  if (submission.kind === PROPOSAL_KINDS.update) {
    const summary = toChangeSummary(submission);

    return summary ? toSentence(capitalize(summary)) : '';
  }

  const controls = Array.isArray(submission.fields?.controlPorts) ? submission.fields.controlPorts.length : 0;
  const word = controls === 1 ? CONTROL_WORDS.one : CONTROL_WORDS.many;

  return toSentence(`${controls} ${word}`);
};

/**
 * Writes who sent a proposal, and when it was sent or what was decided.
 *
 * @param {Object} params
 * @param {Object} params.submission - The proposal.
 * @param {Date} params.now - Current time.
 * @returns {string} The line under the title of the row.
 */
export const toQueueMeta = ({ submission, now }) => {
  const by = `By ${toAuthorName(submission?.author)}`;
  const sent = formatRelativeDay({ date: submission?.updatedAt, now });
  const decidedOn = formatDay({ date: submission?.decidedAt, now });

  switch (submission?.status) {
    case REVIEW_STATUSES.changesRequested:
      return toSentence(`${by}. You asked for changes ${formatRelativeDay({ date: submission.decidedAt, now })}`);
    case REVIEW_STATUSES.approved:
      return decidedOn ? `${by}. Approved on ${decidedOn}.` : `${by}. Approved.`;
    case REVIEW_STATUSES.rejected: {
      const reason = isNonBlankText(submission.note) ? `: ${submission.note.trim()}` : '';
      return toSentence(`${by}. Rejected${decidedOn ? ` on ${decidedOn}` : ''}${reason}`);
    }
    default:
      return [sent ? `${by}, ${sent}.` : `${by}.`, toContentSentence(submission ?? {})].filter(Boolean).join(' ');
  }
};

/**
 * Sums up the automatic checks of a row: whether they all pass, for a pending proposal, or that
 * the author has the next move.
 *
 * @param {Object} params
 * @param {string} params.status - Status of the proposal.
 * @param {unknown} params.checks - Its checks, as the API gives them.
 * @returns {{ text: string, isFine: boolean } | null} The summary, or nothing for an answered
 *   proposal.
 */
export const toCheckSummary = ({ status, checks }) => {
  if (status === REVIEW_STATUSES.changesRequested) return { text: CHECK_SUMMARY_TEXTS.waiting, isFine: true };
  if (status !== REVIEW_STATUSES.pending) return null;

  const failed = countFailedChecks(checks);
  if (failed === 0) return { text: CHECK_SUMMARY_TEXTS.pass, isFine: true };

  return { text: failed === 1 ? CHECK_SUMMARY_TEXTS.one : CHECK_SUMMARY_TEXTS.many(failed), isFine: false };
};

/**
 * Picks the picture of a row: the proposed one, which the API serves to the owner, else the one of
 * the plugin on the site.
 *
 * @param {Object} params
 * @param {Object} params.submission - The proposal.
 * @param {Object | null} params.plugin - Its plugin on the site.
 * @returns {string} The address, or an empty text.
 */
const toPictureUrl = ({ submission, plugin }) => (
  submission.hasImage === true ? ReviewService.buildImageUrl(submission.id) : pickPictureUrl(plugin)
);

/**
 * Tells whether an item of the queue can make a row.
 *
 * @param {unknown} item - Item, as the API gives it.
 * @returns {boolean} Whether it holds a proposal with an id.
 */
const isUsableItem = item => isNonBlankText(item?.submission?.id);

/**
 * Builds the rows of a tab of the review queue.
 *
 * @param {Object} params
 * @param {unknown} params.items - Items of the API, each `{ submission, plugin, checks }`.
 * @param {Date} [params.now] - Current time.
 * @returns {QueueRow[]} The rows, in the order of the API.
 */
export const toQueueRows = ({ items, now = new Date() }) => {
  if (!Array.isArray(items)) return [];

  return items.filter(isUsableItem).map(({ submission, plugin = null, checks = null }) => {
    const status = Object.hasOwn(REVIEW_STATUS_LABELS, submission.status) ? submission.status : REVIEW_STATUSES.pending;
    const isPending = status === REVIEW_STATUSES.pending;
    const isUpdate = submission.kind === PROPOSAL_KINDS.update;

    return {
      id: submission.id,
      title: toProposalTitle({ submission, plugin }),
      kindLabel: PROPOSAL_KIND_LABELS[isUpdate ? PROPOSAL_KINDS.update : PROPOSAL_KINDS.new],
      meta: toQueueMeta({ submission, now }),
      pictureUrl: toPictureUrl({ submission, plugin }),
      checks: toCheckSummary({ status, checks }),
      status,
      statusLabel: REVIEW_STATUS_LABELS[status],
      statusTone: REVIEW_STATUS_TONES[status],
      link: {
        text: isPending ? REVIEW_LINK_TEXTS.review : REVIEW_LINK_TEXTS.view,
        to: toReviewProposalPath(submission.id)
      }
    };
  });
};
