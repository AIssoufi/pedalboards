// Constants
import { FALLBACK_INITIALS, MAX_INITIALS } from './constants';

/**
 * Gives the letters of the avatar of a member: the first letter of each of the first two words of
 * their name.
 *
 * @param {unknown} name - Display name of the member.
 * @returns {string} One or two capital letters, or FALLBACK_INITIALS without a word.
 * @example
 * toInitials('Léa Martin'); // 'LM'
 * toInitials('  issoufi  '); // 'I'
 * toInitials(''); // '?'
 */
export const toInitials = (name) => {
  if (typeof name !== 'string') return FALLBACK_INITIALS;

  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = words.slice(0, MAX_INITIALS).map(word => Array.from(word)[0]).join('');
  return initials ? initials.toLocaleUpperCase() : FALLBACK_INITIALS;
};
