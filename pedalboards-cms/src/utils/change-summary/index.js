// Constants
import { CHANGED_FIELD_WORDS, PICTURE_WORD } from './constants';

/**
 * Tells whether a value is an object, rather than null, an array or a scalar.
 *
 * @param {unknown} value - Value.
 * @returns {boolean} Whether it is.
 */
const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Joins words as a sentence lists them.
 *
 * @param {string[]} words - Words, such as `['name', 'description', 'controls']`.
 * @returns {string} The list, such as `name, description and controls`.
 */
export const joinWords = (words) => {
  if (!Array.isArray(words)) return '';
  if (words.length <= 1) return words.join('');

  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
};

/**
 * Names what a proposal changes: its fields, then its picture. The author space shows it on the
 * cards of the updates, and the review queue on its rows.
 *
 * @param {{ fields?: unknown, hasImage?: unknown } | null} [submission] - Proposal.
 * @returns {string} The list, such as `description and controls`, or an empty text.
 */
export const toChangeSummary = (submission) => {
  const fields = isPlainObject(submission?.fields) ? Object.keys(submission.fields) : [];
  const words = fields.map(field => CHANGED_FIELD_WORDS[field]).filter(Boolean);
  if (submission?.hasImage === true) words.push(PICTURE_WORD);

  return joinWords(words);
};
