// Utils
import { getPluginTitle } from 'pedalboards-frontend/src/utils/plugin-title';

/**
 * Gives the question of the dialog that deletes a plugin.
 *
 * @param {unknown} plugin - Plugin to delete, as the API gives it.
 * @returns {string} The question, such as "Delete AutoFilter?".
 */
export const toDeleteQuestion = plugin => `Delete ${getPluginTitle(plugin)}?`;

/**
 * Gives the message of the toast after a plugin is deleted.
 *
 * @param {unknown} plugin - Deleted plugin, as the API gave it.
 * @returns {string} The message, such as "AutoFilter deleted".
 */
export const toDeletedMessage = plugin => `${getPluginTitle(plugin)} deleted`;

/**
 * Tells whether a value is a plugin that the dialog can ask about.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether the value is an object other than a list.
 */
export const isPluginObject = value => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);
