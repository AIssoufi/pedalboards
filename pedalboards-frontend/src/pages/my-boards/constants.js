/** Name of the page, in its heading, its tab and the account menu. */
export const PAGE_NAME = 'My pedalboards';

/** Eyebrow above the heading. */
export const EYEBROW_TEXT = 'Your account';

/** Under the heading, while the account holds no pedalboard. */
export const EMPTY_COUNT_TEXT = 'Saved boards appear here.';

/** Text of the button that starts a new pedalboard in the builder. */
export const NEW_BOARD_TEXT = 'New pedalboard';

/** Read while the pedalboards of the account load. */
export const LOADING_TEXT = 'Loading your pedalboards';

/** Shown when the pedalboards of the account could not be read. */
export const LOAD_ERROR_TEXT = 'Could not load your pedalboards. Check your connection and try again.';

/** Text of the button that reads them again. */
export const RETRY_TEXT = 'Try again';

/** Plus of the button of a new pedalboard, in 24 by 24. */
export const PLUS_ICON_PATH = 'M12 5v14M5 12h14';

/** Side of the plus, in pixels. */
export const PLUS_ICON_SIZE = 16;

/** Box of the line icons of the page, drawn in 24 by 24. */
export const ICON_VIEW_BOX = '0 0 24 24';

/** Statuses of the list of the pedalboards of the account. */
export const LIST_STATUSES = Object.freeze({
  LOADING: 'loading',
  READY: 'ready',
  FAILED: 'failed'
});

/** Outcomes of the import of the board of the browser. */
export const IMPORT_OUTCOMES = Object.freeze({
  IMPORTED: 'imported',
  FULL: 'full',
  FAILED: 'failed'
});

/** Statuses of the API that the page tells apart. */
export const NOT_FOUND_STATUS = 404;
export const CONFLICT_STATUS = 409;

/** Most pedals that the card of a pedalboard draws, before a count of the others. */
export const PREVIEW_PEDAL_COUNT = 4;

/** Days after which a change is told as "last week", then by its date. */
export const DAYS_IN_A_WEEK = 7;
export const DAYS_IN_TWO_WEEKS = 14;

/** Milliseconds in a day. */
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Format of the date of a change older than two weeks, such as "18 November". */
export const DAY_AND_MONTH_FORMAT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });

/** Format of the date of a change of another year, such as "18 November 2025". */
export const FULL_DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** Texts of the dialog that deletes a pedalboard. */
export const DELETE_TEXTS = Object.freeze({
  TITLE_START: 'Delete',
  PUBLIC_DESCRIPTION: 'Its public page goes too, and the people who copied it keep their own copy. This cannot be undone.',
  PRIVATE_DESCRIPTION: 'This cannot be undone.',
  CANCEL: 'Keep it',
  CONFIRM: 'Delete board',
  BUSY: 'Deleting…',
  FAILED: 'Could not delete it. Check your connection and try again.'
});

/** Texts of the dialog that asks before a board that the browser holds is replaced. */
export const REPLACE_TEXTS = Object.freeze({
  TITLE: 'Replace the board you are editing?',
  DESCRIPTION_END: 'has changes that are not in your account. Opening another board in the builder replaces them.',
  CANCEL: 'Cancel',
  CONFIRM: 'Replace it'
});

/** Messages that the page reads out after an action. */
export const MESSAGES = Object.freeze({
  DELETED: 'was deleted.',
  MADE_PUBLIC: 'is now public.',
  MADE_PRIVATE: 'is now private.',
  VISIBILITY_FAILED: 'Could not change the visibility. Check your connection and try again.',
  IMPORTED: 'is now in your account.',
  IMPORT_FULL: 'Your account holds 100 pedalboards: delete one to add this one.',
  IMPORT_FAILED: 'Could not add it to your account. Check your connection and try again.'
});
