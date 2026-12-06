// Constants
import { REVIEW_STATUSES } from '../../../utils/review/constants';

// Utils
import { formatDay, formatRelativeDay } from '../../../utils/relative-day';

/**
 * Writes when the owner answered a proposal.
 *
 * @param {Object} params
 * @param {Object | null} params.submission - The answered proposal.
 * @param {Date} [params.now] - Current time.
 * @returns {string} The sentence, such as `Approved on 14 November.`, or an empty text for a
 *   pending proposal.
 */
export const toDecisionLine = ({ submission, now = new Date() }) => {
  const day = formatDay({ date: submission?.decidedAt, now });
  const on = day ? ` on ${day}` : '';

  switch (submission?.status) {
    case REVIEW_STATUSES.changesRequested: {
      const when = formatRelativeDay({ date: submission.decidedAt, now });
      return when ? `You asked for changes ${when}.` : 'You asked for changes.';
    }
    case REVIEW_STATUSES.approved:
      return `Approved${on}.`;
    case REVIEW_STATUSES.rejected:
      return `Rejected${on}.`;
    default:
      return '';
  }
};
