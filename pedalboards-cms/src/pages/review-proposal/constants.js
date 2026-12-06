// Constants
import { REVIEW_STATUSES } from '../../utils/review/constants';

/** Name of the breadcrumb, for screen readers */
export const BREADCRUMB_LABEL = 'Breadcrumb';

/** Text of the link back to the queue, first step of the breadcrumb */
export const QUEUE_LINK_TEXT = 'Review queue';

/** Title of the page until the proposal loads, or when it cannot */
export const FALLBACK_TITLE = 'Proposal';

/** Text shown until the first answer of the API */
export const LOADING_TEXT = 'Loading the proposal…';

/** What failed, when the API gives no answer */
export const UNREACHABLE_DESCRIPTION = 'The proposal could not load.';

/** Line under the title of a pending proposal */
export const PENDING_LEDE = 'Nothing changes on the site until you approve.';

/** Start of the small title above the title, by kind */
export const EYEBROW_STARTS = Object.freeze({
  new: 'New plugin proposed by',
  update: 'Update proposed by'
});

/** Line under the title of an answered proposal */
export const ANSWERED_LEDES = Object.freeze({
  [REVIEW_STATUSES.changesRequested]: 'You asked for changes. The author sees your note on their proposal.',
  [REVIEW_STATUSES.approved]: 'Approved: it is live on the site.',
  [REVIEW_STATUSES.rejected]: 'Rejected: the site did not change.'
});
