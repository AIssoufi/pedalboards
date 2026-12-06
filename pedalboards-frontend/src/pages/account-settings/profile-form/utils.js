// Constants
import { INVALID_STATUS, MESSAGES } from './constants';

/**
 * Gives the message of a name that the API did not save.
 *
 * @param {{ status?: number } | undefined} error - Error of the request, a `RequestError`.
 * @returns {string} The message: the name was refused, or the request failed.
 * @example
 * toSaveErrorMessage({ status: 400 }); // 'This name cannot be used. …'
 * toSaveErrorMessage(undefined); // 'Could not save the name. …'
 */
export const toSaveErrorMessage = error => (error?.status === INVALID_STATUS ? MESSAGES.NAME_REFUSED : MESSAGES.SAVE_FAILED);

/**
 * Gives the name that the avatar shows the initials of: the display name being typed, or the
 * start of the address while it is blank.
 *
 * @param {Object} params
 * @param {unknown} params.name - Name in the field.
 * @param {unknown} params.email - Address of the member.
 * @returns {string} The name, empty without either.
 * @example
 * readAvatarName({ name: ' Léa Martin ', email: 'lea@example.com' }); // 'Léa Martin'
 * readAvatarName({ name: '', email: 'lea@example.com' }); // 'lea'
 */
export const readAvatarName = ({ name, email }) => {
  const typedName = typeof name === 'string' ? name.trim() : '';
  if (typedName) return typedName;
  return typeof email === 'string' ? email.split('@')[0].trim() : '';
};
