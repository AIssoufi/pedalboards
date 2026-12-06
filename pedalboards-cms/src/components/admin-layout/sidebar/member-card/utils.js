// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

// Constants
import { ROLE_TEXTS } from './constants';

// What parts the words of a name or of the start of an email
const WORD_SEPARATORS = /[^\p{L}\p{N}]+/u;

// What ends the name in an email address
const DOMAIN_SEPARATOR = '@';

/**
 * Gives the name that the card shows: the display name of the member, or their email when they
 * have none, as after a first sign-in by link.
 *
 * @param {Object} [member] - The signed-in member, as the API gives them.
 * @param {string} [member.name] - Their display name.
 * @param {string} [member.email] - Their email.
 * @returns {string} The name, trimmed, or an empty text without either.
 * @example
 * readCardName({ name: 'Léa Martin', email: 'lea@example.com' }); // 'Léa Martin'
 * readCardName({ name: '', email: 'lea@example.com' }); // 'lea@example.com'
 */
export const readCardName = (member) => {
  const { name, email } = member ?? {};
  if (isNonBlankText(name)) return name.trim();
  if (isNonBlankText(email)) return email.trim();
  return '';
};

/**
 * Gives the role that the card shows below the name.
 *
 * @param {unknown} role - Role of the member, such as `owner`.
 * @returns {string} Its name, or an empty text for a role that the admin does not know.
 * @example
 * toRoleText('author'); // 'Plugin author'
 */
export const toRoleText = role => (Object.hasOwn(ROLE_TEXTS, role) ? ROLE_TEXTS[role] : '');

/**
 * Gives the initials of a name or of an email: the first letter of its first and last words, the
 * domain of an email aside.
 *
 * @param {unknown} identity - Name or email.
 * @returns {string} The initials, in capitals, or an empty text when it holds no letter nor digit.
 * @example
 * toInitials('ada.lovelace@example.com'); // 'AL'
 * toInitials('Léa Martin'); // 'LM'
 */
export const toInitials = (identity) => {
  if (!isNonBlankText(identity)) return '';

  const [name] = identity.split(DOMAIN_SEPARATOR);
  const words = name.split(WORD_SEPARATORS).filter(Boolean);
  const hasSeveralWords = words.length > 1;
  const edgeWords = hasSeveralWords ? [words[0], words.at(-1)] : words;

  return edgeWords.map(word => Array.from(word)[0]).join('').toUpperCase();
};
