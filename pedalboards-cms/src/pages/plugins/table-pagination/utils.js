// Constants
import { FIRST_PAGE } from '../constants';

/**
 * @typedef {object} PageSpan
 * @property {number} page - Page shown, from FIRST_PAGE up to the last page.
 * @property {number} pageCount - Number of pages, 0 when the count is not a whole number.
 */

/**
 * Reads the page shown and the number of pages, so that the pagination never shows a page out of
 * the list.
 *
 * @param {Object} [params]
 * @param {unknown} [params.page] - Page shown.
 * @param {unknown} [params.pageCount] - Number of pages.
 * @returns {PageSpan} The page, kept between the first and the last page, and the count.
 * @example
 * readPageSpan({ page: 7, pageCount: 5 }); // { page: 5, pageCount: 5 }
 */
export const readPageSpan = ({ page, pageCount } = {}) => {
  const isPageCount = Number.isInteger(pageCount) && pageCount > 0;
  const count = isPageCount ? pageCount : 0;
  const isPage = Number.isInteger(page) && page >= FIRST_PAGE;
  const shownPage = isPage ? Math.min(page, Math.max(count, FIRST_PAGE)) : FIRST_PAGE;

  return { page: shownPage, pageCount: count };
};

/**
 * Gives the text that tells where the list stands.
 *
 * @param {PageSpan} pageSpan
 * @returns {string} The text, such as "Page 2 of 5".
 */
export const toPageStatus = ({ page, pageCount }) => `Page ${page} of ${pageCount}`;
