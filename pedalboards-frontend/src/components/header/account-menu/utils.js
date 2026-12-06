// Constants
import { KEYS, MENU_ITEMS } from './constants';

// Utils
import { buildAdminHref } from '../../../utils/admin-href';

/**
 * Gives the items of the menu that a member sees: those of every member, those of their role,
 * and the pages of the admin only when the build gives its address.
 *
 * @param {Object} [params]
 * @param {string} [params.role] - Role of the member, one of MEMBER_ROLES.
 * @param {string|null} [params.adminOrigin] - Address of the admin, empty or null where it is not
 *   deployed.
 * @returns {Array<import('./constants').AccountMenuItem & { href?: string }>} The items, in the
 *   order of MENU_ITEMS, each page of the admin with its `href`.
 */
export const getMenuItems = ({ role, adminOrigin = null } = {}) => MENU_ITEMS
  .filter(({ roles }) => !roles || roles.includes(role))
  .map(item => (item.isExternal ? { ...item, href: buildAdminHref({ adminOrigin, path: item.adminPath }) } : item))
  .filter(({ isExternal, href }) => !isExternal || href !== null);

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

/**
 * Reads the count of the proposals waiting for a decision, from the counts of the review queue.
 *
 * @param {unknown} counts - Counts of each status, as the API gives them.
 * @returns {number} The proposals waiting, or 0 when the counts hold no whole number from 1.
 * @example
 * toPendingCount({ pending: 3, approved: 12 }); // 3
 * toPendingCount(undefined); // 0
 */
export const toPendingCount = (counts) => {
  const pending = counts?.pending;
  const isCount = Number.isInteger(pending) && pending > 0;

  return isCount ? pending : 0;
};
