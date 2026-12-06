// Constants
import { MAX_BADGE_COUNT } from './constants';

/**
 * Gives the text of a badge: the count, or `99+` past the largest one.
 *
 * @param {unknown} count - Number to show, such as the pedals of the board.
 * @returns {string | null} The text, or null when there is nothing to count: the badge is then left out.
 * @example
 * formatBadgeCount(2); // '2'
 * formatBadgeCount(120); // '99+'
 * formatBadgeCount(0); // null
 */
export const formatBadgeCount = count => {
  const isCountable = Number.isInteger(count) && count > 0;
  if (!isCountable) {
    return null;
  }
  return count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : String(count);
};

/**
 * Gives the name that screen readers read for a link with a badge: its label, then the count and
 * what it counts in parentheses. The name starts with the visible label, so voice control finds
 * the link by it.
 *
 * @param {Object} params
 * @param {string} params.label - Text of the link.
 * @param {string | null} params.badge - Text of the badge, from formatBadgeCount.
 * @param {string} [params.countLabel] - What the count counts, such as `pedals`.
 * @returns {string | undefined} The name, or undefined without a badge: the text of the link then
 *   names it.
 * @example
 * buildBadgeLinkName({ label: 'My pedalboard', badge: '2', countLabel: 'pedals' }); // 'My pedalboard (2 pedals)'
 */
export const buildBadgeLinkName = ({ label, badge, countLabel }) => {
  if (!badge) {
    return undefined;
  }
  const countDescription = [badge, countLabel].filter(Boolean).join(' ');
  return `${label} (${countDescription})`;
};
