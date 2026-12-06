// Constants
import { CURRENT_PAGE, CURRENT_SECTION } from './constants';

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
