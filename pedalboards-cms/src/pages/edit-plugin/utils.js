// Constants
import { SAVED_MESSAGE_KEY } from '../../components/plugin-form/constants';

/**
 * Reads the message of a save that the navigation carried, such as the creation of the plugin.
 *
 * @param {unknown} state - State of the navigation.
 * @returns {string} The message, or an empty text without one.
 */
export const readSavedMessage = state => {
  const message = state?.[SAVED_MESSAGE_KEY];

  return typeof message === 'string' ? message : '';
};

/**
 * Reads the plugin of an answer of the API.
 *
 * @param {unknown} response - Answer of the API.
 * @returns {Object|null} The plugin, or null when the answer holds none.
 */
export const readPlugin = response => {
  const data = response?.data;
  const isPlugin = typeof data === 'object' && data !== null && !Array.isArray(data);

  return isPlugin ? data : null;
};
