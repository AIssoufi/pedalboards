/**
 * Texts of the window in which the owner hides a public board with a reason, as the window of
 * "Suspend" asks for one: P8 of `docs/decisions/0024-design-decisions-of-the-member-accounts.md`
 */
export const HIDE_BOARD_TEXTS = Object.freeze({
  TITLE: 'Hide this board?',
  DESCRIPTION: 'Everyone else will find no page at its link. Its author gets an email with your reason and the address to appeal.',
  REASON_LABEL: 'Reason, sent to the author',
  CONFIRM: 'Hide this board',
  BUSY: 'Hiding…',
  CANCEL: 'Cancel'
});

/** Most characters of a reason, as the API takes them. */
export const MAX_REASON_LENGTH = 500;

/** Rows of the field of the reason. */
export const REASON_ROWS = 4;
