// Constants
import { NAME_SAVE_MESSAGES } from '../../../utils/display-name/constants';

/** Texts of the form. */
export const NAME_LABEL = 'Display name';
export const PRIVACY_HINT = 'Your email is never shown to others.';
export const SAVE_TEXT = 'Save';
export const SAVING_TEXT = 'Saving…';
export const SAVED_TEXT = 'Saved';

/** Messages of a name that could not be saved. */
export const MESSAGES = Object.freeze({
  NAME_REQUIRED: 'Enter a display name.',
  ...NAME_SAVE_MESSAGES
});
