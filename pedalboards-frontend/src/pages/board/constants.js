// Constants
import { BOARD_PATHNAME, MY_BOARDS_PATHNAME } from '../../constants/routes';

// Utils
import { buildSignInHref } from '../../utils/sign-in-link';

/** Name of the page of the visitor's own pedalboard, in its heading, its tab and the header. */
export const PAGE_NAME = 'My pedalboard';

/** Name of the page when a shared link shows another pedalboard. */
export const SHARED_PAGE_NAME = 'Shared pedalboard';

/** Dialogs that the actions of the page open. */
export const BOARD_DIALOGS = Object.freeze({
  SHARE: 'share',
  EXPORT: 'export',
  SAVE_PROMPT: 'savePrompt'
});

/**
 * Outcomes of the main action, which the toast reports: kept in the browser, or refused by it,
 * copied from a shared link, or saved to the account of the member, or not, because the account is
 * full, the session ended or the API could not be reached.
 */
export const SAVE_OUTCOMES = Object.freeze({
  SAVED: 'saved',
  FAILED: 'failed',
  COPIED: 'copied',
  SAVED_TO_ACCOUNT: 'savedToAccount',
  ACCOUNT_FULL: 'accountFull',
  SESSION_ENDED: 'sessionEnded',
  ACCOUNT_FAILED: 'accountFailed'
});

/** Outcomes that the toast shows as a failure, without a tick. */
export const FAILED_OUTCOMES = Object.freeze([
  SAVE_OUTCOMES.FAILED,
  SAVE_OUTCOMES.ACCOUNT_FULL,
  SAVE_OUTCOMES.SESSION_ENDED,
  SAVE_OUTCOMES.ACCOUNT_FAILED
]);

/** Outcomes that the save button echoes with "Saved". */
export const SAVED_OUTCOMES = Object.freeze([SAVE_OUTCOMES.SAVED, SAVE_OUTCOMES.SAVED_TO_ACCOUNT]);

/** Most plugins of the rack, as many as one page of the API gives: the whole catalogue today. */
export const RACK_PAGE_SIZE = 100;

/** What the status region reads while the pedals of the chain load. */
export const LOADING_TEXT = 'Loading the pedals';

/** Shown in the chain when its pedals fail to load. */
export const LOAD_ERROR_TEXT = 'Could not load the pedals of the board, try again later.';

/** Shown under the empty chain of the visitor's own board. */
export const EMPTY_OWN_TEXT = 'Your chain is empty. Add pedals from the rack below.';

/** Shown under the empty chain of a shared link. */
export const EMPTY_SHARED_TEXT = 'This shared pedalboard has no pedal.';

/** Ends the note on the pedals that the catalogue no longer has. */
export const MISSING_OWN_TEXT = 'no longer in the catalogue.';

/** Ends the note on the pedals of a shared link that the catalogue does not have. */
export const MISSING_SHARED_TEXT = 'not in the catalogue.';

/** Button that takes the pedals that the catalogue no longer has out of the board. */
export const REMOVE_MISSING_TEXT = 'Remove from the board';

/** Extension of the file of an export. */
export const EXPORT_EXTENSION = '.json';

/** File name of the export of a board whose name gives no letter nor digit. */
export const DEFAULT_FILE_STEM = 'pedalboard';

/** Accents of the letters of a name, which a file name drops once the letters are split from them. */
export const COMBINING_MARK_PATTERN = /\p{M}+/gu;

/** Characters of a name that a file name replaces by a dash. */
export const FILE_NAME_SEPARATOR_PATTERN = /[^a-z0-9]+/g;

/** Dashes at the ends of a file name, which it drops. */
export const FILE_NAME_EDGE_PATTERN = /^-+|-+$/g;

/** Spaces of the JSON of an export, which keep it readable. */
export const EXPORT_INDENT = 2;

/** Ends the toast once the board is saved, after its name. */
export const SAVED_TEXT = 'saved in this browser';

/** Ends the toast once a shared board became the visitor's own, after its name. */
export const COPIED_TEXT = 'is now your pedalboard';

/** Ends the toast once the board is saved in the account of the member, after its name. */
export const SAVED_TO_ACCOUNT_TEXT = 'saved to your account.';

/** Toast of a save that the browser refused. */
export const SAVE_FAILED_TEXT = 'Could not save: this browser blocks or fills its storage.';

/** Toast of a save that the account refused, as it holds as many pedalboards as it may. */
export const ACCOUNT_FULL_TEXT = 'Your account holds 100 pedalboards: delete one to save this one.';

/** Toast of a save refused because the session of the member ended. */
export const SESSION_ENDED_TEXT = 'Your session has ended: sign in again to save this board.';

/** Toast of a save that did not reach the account. */
export const ACCOUNT_FAILED_TEXT = 'Could not save to your account. Check your connection and try again.';

/** Link of a toast to the pedalboards of the account. */
const MY_BOARDS_LINK = Object.freeze({ to: MY_BOARDS_PATHNAME, text: 'My pedalboards' });

/** Link of a toast to the sign-in page, which comes back to the builder. */
const SIGN_IN_LINK = Object.freeze({ to: buildSignInHref(BOARD_PATHNAME), text: 'Sign in' });

/**
 * Content of the toast of each outcome: its text, which follows the name of the board in bold
 * when `hasName` is true, and the link that ends it, if any.
 *
 * @type {Readonly<Record<string, { text: string, hasName: boolean, link?: { to: string, text: string } }>>}
 */
export const TOAST_CONTENTS = Object.freeze({
  [SAVE_OUTCOMES.SAVED]: { text: SAVED_TEXT, hasName: true },
  [SAVE_OUTCOMES.COPIED]: { text: COPIED_TEXT, hasName: true },
  [SAVE_OUTCOMES.SAVED_TO_ACCOUNT]: { text: SAVED_TO_ACCOUNT_TEXT, hasName: true, link: MY_BOARDS_LINK },
  [SAVE_OUTCOMES.FAILED]: { text: SAVE_FAILED_TEXT, hasName: false },
  [SAVE_OUTCOMES.ACCOUNT_FULL]: { text: ACCOUNT_FULL_TEXT, hasName: false, link: MY_BOARDS_LINK },
  [SAVE_OUTCOMES.SESSION_ENDED]: { text: SESSION_ENDED_TEXT, hasName: false, link: SIGN_IN_LINK },
  [SAVE_OUTCOMES.ACCOUNT_FAILED]: { text: ACCOUNT_FAILED_TEXT, hasName: false }
});
