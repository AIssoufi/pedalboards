// Constants
import {
  FALLBACK_INITIALS, KEYS, MAX_INITIALS, MENU_ITEMS
} from './constants';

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

/**
 * Gives the items of the menu that a member sees: those of every member, those of their role,
 * and the admin only when the build gives its address.
 *
 * @param {Object} [params]
 * @param {string} [params.role] - Role of the member, one of MEMBER_ROLES.
 * @param {string|null} [params.adminUrl] - Address of the admin, null where it is not deployed.
 * @returns {Array<import('./constants').AccountMenuItem & { href?: string }>} The items, in the
 *   order of MENU_ITEMS, the admin with its `href`.
 */
export const getMenuItems = ({ role, adminUrl = null } = {}) => MENU_ITEMS
  .filter(({ roles }) => !roles || roles.includes(role))
  .filter(({ isExternal }) => !isExternal || Boolean(adminUrl))
  .map(item => (item.isExternal ? { ...item, href: adminUrl } : item));

/**
 * Gives the item that an arrow key, Home or End moves the focus to. The arrows go round: down
 * from the last item is the first one.
 *
 * @param {Object} params
 * @param {number} params.index - Index of the item that has the focus, -1 when none has it.
 * @param {number} params.count - Number of items.
 * @param {string} params.key - Key pressed, one of KEYS.
 * @returns {number|null} The index of the item to focus, or null for another key or no item.
 * @example
 * getNextIndex({ index: 2, count: 3, key: 'ArrowDown' }); // 0
 * getNextIndex({ index: -1, count: 3, key: 'ArrowUp' }); // 2
 */
export const getNextIndex = ({ index, count, key }) => {
  const hasItems = Number.isInteger(count) && count > 0;
  if (!hasItems) return null;

  const lastIndex = count - 1;
  const isFocusedItem = Number.isInteger(index) && index >= 0 && index <= lastIndex;
  switch (key) {
    case KEYS.ARROW_DOWN:
      return isFocusedItem && index < lastIndex ? index + 1 : 0;
    case KEYS.ARROW_UP:
      return isFocusedItem && index > 0 ? index - 1 : lastIndex;
    case KEYS.HOME:
      return 0;
    case KEYS.END:
      return lastIndex;
    default:
      return null;
  }
};
