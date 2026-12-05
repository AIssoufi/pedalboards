// Constants
import { SAVED_MESSAGE_KEY } from './constants';

/**
 * Reads the message that a navigation carries, such as the creation or the delete of a plugin.
 *
 * @param {unknown} state - State of the navigation.
 * @returns {string} The message, or an empty text without one.
 * @example
 * readSavedMessage({ savedMessage: 'Gate created' }); // 'Gate created'
 * readSavedMessage(null); // ''
 */
export const readSavedMessage = state => {
  const message = state?.[SAVED_MESSAGE_KEY];

  return typeof message === 'string' ? message : '';
};

/**
 * Gives the state of a navigation that carries a message to the next page.
 *
 * @param {unknown} message - Message to show there.
 * @returns {Object} The state, which holds the message, or an empty text for a value that is not
 *   a text.
 * @example
 * toSavedMessageState('Gate deleted'); // { savedMessage: 'Gate deleted' }
 */
export const toSavedMessageState = message => ({
  [SAVED_MESSAGE_KEY]: typeof message === 'string' ? message : ''
});
