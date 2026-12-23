/**
 * Texts of the window in which the owner suspends a member with a reason (#333, E2 of
 * `docs/decisions/0024-design-decisions-of-the-member-accounts.md`). It mirrors the window of "Hide
 * this board" on the site, as C3 of the same record says.
 */
export const SUSPEND_TEXTS = Object.freeze({
  TITLE_START: 'Suspend',
  FALLBACK_NAME: 'this member',
  DESCRIPTION: 'They are signed out and can no longer sign in; their public boards are hidden and their '
    + 'proposals paused. They get an email with your reason and the address to appeal.',
  REASON_LABEL: 'Reason, sent to the member',
  CONFIRM: 'Suspend',
  BUSY: 'Suspending…',
  CANCEL: 'Cancel'
});

/** Most characters of a reason, as the API takes them */
export const MAX_REASON_LENGTH = 500;

/** Rows of the field of the reason */
export const REASON_ROWS = 4;
