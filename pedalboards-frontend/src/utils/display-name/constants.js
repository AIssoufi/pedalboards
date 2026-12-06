/** Most characters of a display name, as the API takes them. */
export const MAX_DISPLAY_NAME_LENGTH = 50;

/** HTTP status of a name that the API refuses. */
export const INVALID_NAME_STATUS = 400;

/** Messages of a display name that could not be saved. */
export const NAME_SAVE_MESSAGES = Object.freeze({
  NAME_REFUSED: 'This name cannot be used. Use 1 to 50 characters, on one line.',
  SAVE_FAILED: 'Could not save the name. Check your connection and try again.'
});
