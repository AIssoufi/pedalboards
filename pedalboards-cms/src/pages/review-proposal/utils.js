// Services
import { ReviewService } from '../../services';

// Constants
import { ANSWERED_LEDES, EYEBROW_STARTS, PENDING_LEDE } from './constants';
import { PROPOSAL_KINDS, REVIEW_STATUSES } from '../../utils/review/constants';

// Utils
import { pickPictureUrl } from '../../utils/plugin-picture-url';
import { formatRelativeDay } from '../../utils/relative-day';
import { toAuthorName } from '../../utils/review';

/**
 * Writes the small title above the title of a proposal: its kind, who proposed it and when.
 *
 * @param {Object} params
 * @param {Object | null} params.submission - The proposal.
 * @param {Date} [params.now] - Current time.
 * @returns {string} The text, such as `Update proposed by Léa Martin, today`.
 */
export const toEyebrow = ({ submission, now = new Date() }) => {
  const isUpdate = submission?.kind === PROPOSAL_KINDS.update;
  const start = isUpdate ? EYEBROW_STARTS.update : EYEBROW_STARTS.new;
  const when = formatRelativeDay({ date: submission?.updatedAt, now });
  const by = `${start} ${toAuthorName(submission?.author)}`;

  return when ? `${by}, ${when}` : by;
};

/**
 * Writes the line under the title: that nothing changes before an approval, or what the decision
 * did.
 *
 * @param {unknown} status - Status of the proposal.
 * @returns {string} The line.
 */
export const toLede = status => (Object.hasOwn(ANSWERED_LEDES, status) ? ANSWERED_LEDES[status] : PENDING_LEDE);

/**
 * Picks the picture of a proposal: the proposed one, which the API serves to the owner while the
 * proposal holds it, else the one of the plugin on the site.
 *
 * @param {Object} params
 * @param {Object | null} params.submission - The proposal.
 * @param {Object | null} params.plugin - Its plugin on the site.
 * @returns {string} The address, or an empty text.
 */
export const toProposalPictureUrl = ({ submission, plugin }) => (
  submission?.hasImage === true ? ReviewService.buildImageUrl(submission.id) : pickPictureUrl(plugin)
);

/**
 * Tells whether a proposal waits for a decision.
 *
 * @param {Object | null} submission - The proposal.
 * @returns {boolean} Whether it is pending.
 */
export const isPending = submission => submission?.status === REVIEW_STATUSES.pending;
