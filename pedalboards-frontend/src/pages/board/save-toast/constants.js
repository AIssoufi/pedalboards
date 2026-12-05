// Constants
import { BOARD_PATHNAME, MY_BOARDS_PATHNAME } from '../../../constants/routes';
import { SAVE_OUTCOMES } from '../constants';

// Utils
import { buildSignInHref } from '../../../utils/sign-in-link';

/** Time a toast stays before it hides by itself, in ms. */
export const TOAST_DURATION = 5000;

/** Name of the button that hides the toast. */
export const DISMISS_LABEL = 'Dismiss';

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

/** Box of the icons of the toast, drawn in 24 by 24 as the other line icons. */
export const TOAST_ICON_VIEW_BOX = '0 0 24 24';

/** Tick of a toast that reports a success. */
export const TICK_ICON_PATH = 'M5 12.5l4.5 4.5L19 7.5';

/** Cross of the dismiss button. */
export const DISMISS_ICON_PATH = 'M6 6l12 12M18 6L6 18';

/** Side of the tick, in pixels. */
export const TICK_ICON_SIZE = 18;

/** Side of the cross, in pixels. */
export const DISMISS_ICON_SIZE = 14;
