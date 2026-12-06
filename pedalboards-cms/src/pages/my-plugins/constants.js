/** Small title above the heading, which names the space */
export const PAGE_EYEBROW = 'Author space';

/** Heading of the page */
export const PAGE_TITLE = 'My plugins';

/** Sentence under the heading */
export const PAGE_LEDE = 'The plugins you proposed, and where each one stands.';

/** Text of the link to the form that proposes a plugin */
export const PROPOSE_TEXT = 'Propose a plugin';

/** Name of the list of the cards, for screen readers */
export const LIST_LABEL = 'Your plugins and proposals';

/** Text while the plugins load */
export const LOADING_TEXT = 'Loading your plugins…';

/** What the API failure costs the page */
export const UNREACHABLE_DESCRIPTION = 'Your plugins could not load.';

/** Note under the list */
export const FOOTER_TEXT = 'A proposal in review can be withdrawn; a live plugin changes only once its update is approved.';

/** Texts of a member who has proposed nothing yet */
export const EMPTY_TEXTS = Object.freeze({
  title: 'No plugin yet',
  text: 'Propose a plugin: the owner reviews it before it appears in the library.'
});

/** Where a plugin or a proposal stands, as its card tells it */
export const CARD_STATUSES = Object.freeze({
  live: 'live',
  review: 'review',
  changes: 'changes',
  rejected: 'rejected'
});

/** Label of each status */
export const STATUS_LABELS = Object.freeze({
  [CARD_STATUSES.live]: 'Live',
  [CARD_STATUSES.review]: 'In review',
  [CARD_STATUSES.changes]: 'Changes requested',
  [CARD_STATUSES.rejected]: 'Rejected'
});

/** Order of the cards: what waits for the member first, the closed proposals last */
export const STATUS_ORDER = Object.freeze([
  CARD_STATUSES.changes, CARD_STATUSES.review, CARD_STATUSES.live, CARD_STATUSES.rejected
]);

/** Status of the card of a proposal, by the status that the API gives it */
export const SUBMISSION_CARD_STATUSES = Object.freeze({
  pending: CARD_STATUSES.review,
  changes_requested: CARD_STATUSES.changes,
  rejected: CARD_STATUSES.rejected
});

/** Kinds of a proposal, as the API gives them */
export const SUBMISSION_KINDS = Object.freeze({ new: 'new', update: 'update' });

/** Texts of the main action of a card */
export const ACTION_TEXTS = Object.freeze({
  fix: 'Fix and send again',
  view: 'View the proposal',
  propose: 'Propose changes'
});

/** Texts of the button that withdraws a proposal, or deletes a rejected one */
export const WITHDRAW_TEXTS = Object.freeze({
  withdraw: 'Withdraw',
  delete: 'Delete the proposal'
});

/** Text of the link to the page of a live plugin on the site */
export const SITE_LINK_TEXT = 'On the site';

/** Who wrote the note of a card */
export const NOTE_AUTHOR = 'Owner:';

/** Words that name the changed fields of an update */
export const CHANGED_FIELD_WORDS = Object.freeze({
  name: 'name',
  label: 'label',
  brand: 'brand',
  version: 'version',
  uri: 'LV2 identifier',
  description: 'description',
  categories: 'categories',
  author: 'author',
  controlPorts: 'controls'
});

/** Word of a proposed picture */
export const PICTURE_WORD = 'picture';
