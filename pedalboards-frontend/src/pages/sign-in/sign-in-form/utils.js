// Constants
import { CONTACT_EMAIL } from '../../../constants/owner';

/**
 * Part of a message of the form: plain text, or the contact address, which the form makes a link.
 *
 * @typedef {Object} MessagePart
 * @property {string} text - Its text.
 * @property {boolean} isContactAddress - Whether it is the contact address.
 * @property {number} start - Where it starts in the message, which tells the parts apart.
 */

/**
 * Cuts a message around the contact address, so that the form writes it as a `mailto:` link, such
 * as in the message of a suspended account.
 *
 * @param {unknown} message - Message of the form.
 * @returns {MessagePart[]} Its parts in order, without empty ones; none for a message that is not
 *   a text.
 * @example
 * splitContactAddress('Write to contact@issoufi.fr.');
 * // [{ text: 'Write to ', isContactAddress: false, start: 0 },
 * //  { text: 'contact@issoufi.fr', isContactAddress: true, start: 9 },
 * //  { text: '.', isContactAddress: false, start: 27 }]
 */
export const splitContactAddress = (message) => {
  if (typeof message !== 'string') return [];

  const texts = message.split(CONTACT_EMAIL).flatMap((text, index) => (index === 0 ? [text] : [CONTACT_EMAIL, text]));
  const starts = texts.map((_, index) => texts.slice(0, index).join('').length);
  return texts
    .map((text, index) => ({ text, isContactAddress: index % 2 === 1, start: starts[index] }))
    .filter(part => part.text !== '');
};
