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
