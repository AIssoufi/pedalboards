// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

// Constants
import { DOMAIN_SEPARATOR, WORD_SEPARATORS } from './constants';

/**
 * Gives the initials of a name or of an email: the first letter of its first and last words, the
 * domain of an email aside. The card of the signed-in member, the author of a proposal and the
 * members page show them in a round avatar.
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
