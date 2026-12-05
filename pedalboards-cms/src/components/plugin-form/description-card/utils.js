/**
 * Counts the characters of the description, as the owner reads them.
 *
 * @param {unknown} text - Description.
 * @returns {string} The count and its noun, such as "256 characters" or "1 character".
 */
export const toCharacterCount = text => {
  const count = typeof text === 'string' ? Array.from(text).length : 0;

  return `${count.toLocaleString('en')} ${count === 1 ? 'character' : 'characters'}`;
};
