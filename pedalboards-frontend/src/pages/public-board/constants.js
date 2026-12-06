/** Name of the page, in its eyebrow, its breadcrumb and its tab while the board loads. */
export const PAGE_NAME = 'Shared pedalboard';

/** Steps of the reading of the board: being read, read, unknown to the API, or not read. */
export const BOARD_STATUSES = Object.freeze({
  LOADING: 'loading',
  READY: 'ready',
  NOT_FOUND: 'notFound',
  FAILED: 'failed'
});

/** Statuses of the API that the page tells apart. */
export const UNAUTHORIZED_STATUS = 401;
export const NOT_FOUND_STATUS = 404;
export const CONFLICT_STATUS = 409;

/** What the page says while the board loads. */
export const LOADING_TEXT = 'Loading the pedalboard';

/** Error of a board that could not be read. */
export const LOAD_ERROR_TEXT = 'Could not load this pedalboard. Check your connection and try again.';

/** Text of the button that reads the board again. */
export const RETRY_TEXT = 'Try again';

/** What the chain says while its pedals load. */
export const PEDALS_LOADING_TEXT = 'Loading the pedals';

/** Error of pedals that could not be read. */
export const PEDALS_ERROR_TEXT = 'Could not load the pedals of this board. Check your connection and reload the page.';

/** What the chain says when the board has no pedal. */
export const EMPTY_CHAIN_TEXT = 'This pedalboard has no pedal.';

/** Ends the note on the pedals that the catalogue no longer holds, after their count. */
export const MISSING_TEXT_END = 'not in the catalogue.';

/** Title of the description of the board. */
export const ABOUT_TITLE = 'About this board';

/**
 * Outcomes of a copy of the board to the account of the member, which the toast reports: copied,
 * or not, because the account is full, the session ended or the API could not be reached.
 */
export const COPY_OUTCOMES = Object.freeze({
  COPIED: 'copied',
  ACCOUNT_FULL: 'accountFull',
  SESSION_ENDED: 'sessionEnded',
  FAILED: 'failed'
});

/** Outcomes that the toast shows as a failure, without a tick. */
export const FAILED_COPY_OUTCOMES = Object.freeze([
  COPY_OUTCOMES.ACCOUNT_FULL,
  COPY_OUTCOMES.SESSION_ENDED,
  COPY_OUTCOMES.FAILED
]);

/** Ends the toast once the board is in the account, after its name. */
export const COPIED_TEXT = 'is now in your pedalboards.';

/** Text of the link of that toast, to the pedalboards of the account. */
export const OPEN_TEXT = 'Open';

/** Toast of a copy that the account refused, as it holds as many pedalboards as it may. */
export const ACCOUNT_FULL_TEXT = 'Your account holds 100 pedalboards: delete one to copy this one.';

/** Text of the link of that toast. */
export const MY_BOARDS_TEXT = 'My pedalboards';

/** Toast of a copy refused because the session of the member ended. */
export const SESSION_ENDED_TEXT = 'Your session has ended: sign in again to copy this board.';

/** Text of the link of that toast, to the sign-in page. */
export const SIGN_IN_TEXT = 'Sign in';

/** Toast of a copy that did not reach the account. */
export const COPY_FAILED_TEXT = 'Could not copy to your account. Check your connection and try again.';

/** What became of the last copy of the link of the page. */
export const LINK_STATES = Object.freeze({
  COPIED: 'copied',
  FAILED: 'failed'
});

/** What the status region reads once the link is copied. */
export const LINK_COPIED_MESSAGE = 'The link of the board is copied.';

/** Error of a link that the browser refused to copy. */
export const LINK_FAILED_TEXT = 'Could not copy the link: copy it from the address bar.';
