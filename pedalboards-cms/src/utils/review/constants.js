/** Statuses of a proposal, as the API names them, which are also the tabs of the review queue */
export const REVIEW_STATUSES = Object.freeze({
  pending: 'pending',
  changesRequested: 'changes_requested',
  approved: 'approved',
  rejected: 'rejected'
});

/** Visible name of each status */
export const REVIEW_STATUS_LABELS = Object.freeze({
  [REVIEW_STATUSES.pending]: 'Pending',
  [REVIEW_STATUSES.changesRequested]: 'Changes requested',
  [REVIEW_STATUSES.approved]: 'Approved',
  [REVIEW_STATUSES.rejected]: 'Rejected'
});

/** Tone of the pill of each status, one of the tones of StatusPill */
export const REVIEW_STATUS_TONES = Object.freeze({
  [REVIEW_STATUSES.pending]: 'accent',
  [REVIEW_STATUSES.changesRequested]: 'info',
  [REVIEW_STATUSES.approved]: 'ok',
  [REVIEW_STATUSES.rejected]: 'danger'
});

/** Kinds of a proposal: a new plugin, or changes to a plugin on the site */
export const PROPOSAL_KINDS = Object.freeze({ new: 'new', update: 'update' });

/** Visible name of each kind */
export const PROPOSAL_KIND_LABELS = Object.freeze({
  [PROPOSAL_KINDS.new]: 'New plugin',
  [PROPOSAL_KINDS.update]: 'Update'
});

/** Statuses of an automatic check, as the API names them: `none` has nothing to check */
export const CHECK_STATUSES = Object.freeze({ pass: 'pass', fail: 'fail', none: 'none' });

/**
 * Event of the window that a saved decision sends, so that the count of the proposals waiting
 * loads again without a change of page
 */
export const REVIEW_DECIDED_EVENT = 'pedalboards:review-decided';

/** Start of the title of an update, before the name of its plugin */
export const UPDATE_TITLE_START = 'Changes to ';

/** Name of an author whose account has no name */
export const UNNAMED_AUTHOR = 'A member';

/** How the decision texts call an author whose account has no name */
export const UNNAMED_AUTHOR_FIRST_NAME = 'the author';

/** Spaces between the words of a name */
export const NAME_WORD_SEPARATOR = /\s+/;
