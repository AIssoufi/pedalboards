// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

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
