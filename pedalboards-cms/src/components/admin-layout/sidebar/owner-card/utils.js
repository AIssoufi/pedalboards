// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

/** Characters between the words of an identity, such as the dot of `ada.lovelace` */
const WORD_SEPARATORS = /[^\p{L}\p{N}]+/u;

/** Character before the domain of an email address */
const DOMAIN_SEPARATOR = '@';

/**
 * Reads the email of the signed-in owner from the answer of `GET /api/admin/me`.
 *
 * @param {unknown} answer - Answer of the API, `{ data: { email } }`.
 * @returns {string} The email, trimmed, or an empty text when the answer has none.
 * @example
 * readOwnerEmail({ data: { email: ' ada@example.com ' } }); // 'ada@example.com'
 */
export const readOwnerEmail = (answer) => {
  const email = answer?.data?.email;

  return isNonBlankText(email) ? email.trim() : '';
};

/**
 * Gives the initials of an identity: the first letters of its first and last words, before the
 * domain of an email address.
 *
 * @param {unknown} identity - Email address or name.
 * @returns {string} One or two capital letters, or an empty text when the identity has no letter
 *   nor digit.
 * @example
 * toInitials('ada.lovelace@example.com'); // 'AL'
 * toInitials('owner@example.com'); // 'O'
 */
export const toInitials = (identity) => {
  if (!isNonBlankText(identity)) return '';

  const [name] = identity.split(DOMAIN_SEPARATOR);
  const words = name.split(WORD_SEPARATORS).filter(Boolean);
  const hasSeveralWords = words.length > 1;
  const edgeWords = hasSeveralWords ? [words[0], words.at(-1)] : words;

  return edgeWords.map(word => Array.from(word)[0]).join('').toUpperCase();
};
