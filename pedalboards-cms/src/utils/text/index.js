/**
 * Tells whether a value is a text with at least one character.
 * @param {*} value value to check, from any source
 * @returns {boolean} true for a non-empty string, false for anything else
 * @example
 * isNonEmptyText('plugin not found'); // true
 * isNonEmptyText(''); // false
 * isNonEmptyText(404); // false
 */
export const isNonEmptyText = value => typeof value === 'string' && value !== '';

/**
 * Starts a sentence with a capital, as one that starts with a stand-in name such as "the author".
 * @param {*} value sentence, from any source
 * @returns {string} the sentence, its first character in capitals, or an empty text for anything else
 * @example
 * toSentenceStart('the author gets an email.'); // 'The author gets an email.'
 * toSentenceStart('Léa gets an email.'); // 'Léa gets an email.'
 */
export const toSentenceStart = value => (isNonEmptyText(value) ? `${value[0].toUpperCase()}${value.slice(1)}` : '');
