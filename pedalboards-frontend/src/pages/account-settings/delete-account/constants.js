// Constants
import { DELETE_CONFIRMATION } from '../../../services/constants';

/** Word that the member types to confirm, as the API asks for it. */
export const DELETE_WORD = DELETE_CONFIRMATION;

/** HTTP status of a deletion that the API refuses: the account of the owner. */
export const OWNER_REFUSED_STATUS = 403;

/** Texts of the section and of its dialog. */
export const DELETE_BUTTON_TEXT = 'Delete my account';
export const DIALOG_TITLE = 'Delete your account?';
export const CONFIRM_LABEL = `Type ${DELETE_WORD} to confirm`;
export const CANCEL_TEXT = 'Keep my account';
export const CONFIRM_TEXT = 'Delete for good';
export const BUSY_TEXT = 'Deleting…';
export const OWNER_NOTE = 'The account of the owner cannot be deleted, as the site needs it. Give the '
  + 'role to another account first.';

/** End of the description of the dialog, after what is erased. */
export const DESCRIPTION_END = 'are erased at once. This cannot be undone. Download your data first '
  + 'if you want to keep a copy.';

/** Messages of a deletion that failed. */
export const MESSAGES = Object.freeze({
  OWNER_REFUSED: 'The account of the owner cannot be deleted.',
  DELETE_FAILED: 'Could not delete the account. Check your connection and try again.'
});

/** Warning sign before the title of the dialog, from the design, in 24 by 24. */
export const WARNING_ICON_PATH = 'M12 3 2 20h20L12 3zM12 10v4M12 17v.01';
