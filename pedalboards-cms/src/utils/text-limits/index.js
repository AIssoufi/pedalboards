// Utils
import { countCharacters, toSavedText } from '../../../../pedalboards-core-service/src/utils/proposal-text';

/** Locale of the numbers of the messages, such as 2,000 */
const NUMBER_LOCALE = 'en';

/**
 * Tells whether a text is longer than its limit, once saved: trimmed, a simple emoji and a line
 * break as one character each, as the API counts them.
 *
 * @param {Object} [params]
 * @param {unknown} [params.value] - Typed text.
 * @param {number} [params.maxLength] - Most characters that the API takes; no limit without it.
 * @returns {boolean} Whether it is too long.
 */
export const isTooLong = ({ value, maxLength } = {}) => (
  Number.isFinite(maxLength) && countCharacters(toSavedText(value)) > maxLength
);

/**
 * Checks the length of a text, for the message under its field.
 *
 * @param {Object} [params]
 * @param {unknown} [params.value] - Typed text.
 * @param {number} [params.maxLength] - Most characters that the API takes; no limit without it.
 * @returns {string} The message, or an empty text when the text fits.
 * @example
 * toLengthError({ value: 'x'.repeat(2001), maxLength: 2000 }); // 'Use 2,000 characters at most.'
 */
export const toLengthError = ({ value, maxLength } = {}) => (
  isTooLong({ value, maxLength })
    ? `Use ${maxLength.toLocaleString(NUMBER_LOCALE)} characters at most.`
    : ''
);
