// How the texts of a proposed plugin are read and measured. The form of the admin panel imports this
// file too, so that it counts what the API counts (#488): it imports nothing.

/** Line break of a form: a multipart form sends CRLF for each one of a text area, whatever the system */
const FORM_LINE_BREAK = /\r\n?/g;

/** Protocol of the address of the picture of an author */
const AVATAR_PROTOCOL = 'https:';

/**
 * Gives a text as a proposal saves it: trimmed, each line break as one character. Without it, a
 * description would count each of its line breaks twice.
 *
 * @param {unknown} value - Text as the form sends it, or a value of a JSON field.
 * @returns {string} The text, or an empty text for any other value.
 * @example
 * toSavedText(' One\r\nTwo '); // 'One\nTwo'
 */
export const toSavedText = value => (typeof value === 'string' ? value.replace(FORM_LINE_BREAK, '\n').trim() : '');

/**
 * Counts the characters of a text, a simple emoji as one.
 *
 * @param {string} text - Text, as toSavedText gives it.
 * @returns {number} Its number of characters.
 */
export const countCharacters = text => [...text].length;

/**
 * Tells whether a text is an https address, the only one that the picture of an author may have.
 *
 * @param {string} text - Text, as toSavedText gives it.
 * @returns {boolean} Whether it is one.
 */
export const isHttpsAddress = text => URL.canParse(text) && new URL(text).protocol === AVATAR_PROTOCOL;
