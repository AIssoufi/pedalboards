// Constants
import { CURRENT_PAGE, CURRENT_SECTION, MAX_BADGE_COUNT } from './constants';

/**
 * Tells whether a path is a section path or lies under it: `/plugin/2` lies under `/plugin`, while
 * `/pluginsx` does not lie under `/plugins`.
 *
 * @param {Object} params
 * @param {string} params.pathname - Path of the page shown.
 * @param {string} params.sectionPath - Path of the section, such as `/plugin`.
 * @returns {boolean} True when the page belongs to the section.
 */
export const isPathInSection = ({ pathname, sectionPath }) => {
  const isReadable = typeof pathname === 'string' && typeof sectionPath === 'string' && sectionPath !== '';
  if (!isReadable) {
    return false;
  }
  return pathname === sectionPath || pathname.startsWith(`${sectionPath}/`);
};

/**
 * Gives the `aria-current` value of a link of the navigation: `page` on its own page, `true` on
 * another page of its section, none elsewhere.
 *
 * @param {Object} params
 * @param {string} params.pathname - Path of the page shown, without its query.
 * @param {string} params.to - Path the link leads to.
 * @param {string[]} [params.sectionPaths] - Paths under which the link is the current one.
 * @returns {'page' | 'true' | undefined} The value, undefined when the link is not current.
 * @example
 * getCurrentState({ pathname: '/plugin/2', to: '/plugins', sectionPaths: ['/plugins', '/plugin'] }); // 'true'
 */
export const getCurrentState = ({ pathname, to, sectionPaths = [] }) => {
  if (pathname === to) {
    return CURRENT_PAGE;
  }
  const paths = Array.isArray(sectionPaths) ? sectionPaths : [];
  const isInSection = paths.some(sectionPath => isPathInSection({ pathname, sectionPath }));
  return isInSection ? CURRENT_SECTION : undefined;
};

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
