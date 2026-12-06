// Constants
import { INVALID_NAME_STATUS, NAME_SAVE_MESSAGES } from './constants';

/**
 * Gives the message of a display name that the API did not save.
 *
 * @param {{ status?: number } | null | undefined} error - Error of the request, a `RequestError`.
 * @returns {string} The message: the name was refused, or the request failed.
 * @example
 * toNameSaveErrorMessage({ status: 400 }); // 'This name cannot be used. …'
 * toNameSaveErrorMessage(undefined); // 'Could not save the name. …'
 */
export const toNameSaveErrorMessage = error => (
  error?.status === INVALID_NAME_STATUS ? NAME_SAVE_MESSAGES.NAME_REFUSED : NAME_SAVE_MESSAGES.SAVE_FAILED
);
