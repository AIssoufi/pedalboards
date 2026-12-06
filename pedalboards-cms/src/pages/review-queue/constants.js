// Constants
import { REVIEW_STATUSES } from '../../utils/review/constants';

/** Small title above the title of the page */
export const PAGE_EYEBROW = 'Moderation';

/** Title of the page */
export const PAGE_TITLE = 'Review queue';

/** Line under the title */
export const PAGE_LEDE = 'Proposals of the members wait here until you approve them.';

/** Name of the parameter of the address that holds the tab */
export const STATUS_PARAM = 'status';

/** Name of the list of the proposals of a tab, for screen readers */
export const LIST_LABEL = 'Proposals';

/** Text shown until the first answer of the API */
export const LOADING_TEXT = 'Loading the proposals…';

/** What failed, when the API gives no answer */
export const UNREACHABLE_DESCRIPTION = 'The review queue could not load.';

/** Text of a tab without a proposal */
export const EMPTY_TEXTS = Object.freeze({
  [REVIEW_STATUSES.pending]: 'Nothing here. The queue is clear.',
  [REVIEW_STATUSES.changesRequested]: 'Nothing here. No proposal waits for its author.',
  [REVIEW_STATUSES.approved]: 'Nothing here yet.',
  [REVIEW_STATUSES.rejected]: 'Nothing here.'
});

/** Texts of the summary of the automatic checks of a row */
export const CHECK_SUMMARY_TEXTS = Object.freeze({
  pass: 'All checks pass',
  one: '1 check to look at',
  many: count => `${count} checks to look at`,
  waiting: 'Waiting for the author'
});

/** Text of the link to the review of a proposal, pending or answered */
export const REVIEW_LINK_TEXTS = Object.freeze({ review: 'Review', view: 'View' });
