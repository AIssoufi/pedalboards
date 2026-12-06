/** Most characters of a display name, as the API takes them. */
export const MAX_NAME_LENGTH = 50;

/** HTTP status of a name that the API refuses. */
export const INVALID_STATUS = 400;

/** Texts of the form. */
export const NAME_LABEL = 'Display name';
export const PRIVACY_HINT = 'Your email is never shown to others.';
export const SAVE_TEXT = 'Save';
export const SAVING_TEXT = 'Saving…';
export const SAVED_TEXT = 'Saved';

/** Messages of a name that could not be saved. */
export const MESSAGES = Object.freeze({
  NAME_REQUIRED: 'Enter a display name.',
  NAME_REFUSED: 'This name cannot be used. Use 1 to 50 characters, on one line.',
  SAVE_FAILED: 'Could not save the name. Check your connection and try again.'
});
