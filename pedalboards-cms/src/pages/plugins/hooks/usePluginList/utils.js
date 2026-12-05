// Constants
import { NO_PLUGINS, UNKNOWN_PAGE_COUNT } from '../../constants';

// Utils
import { readCount, readLoadedPage, readPageCount } from '../../utils';

/**
 * @typedef {object} ListAnswer
 * @property {Object[]} plugins - Plugins of the page.
 * @property {number} count - Number of plugins of the whole list.
 * @property {number} pageCount - Number of pages of the list.
 * @property {number} currentPage - Page that the answer holds.
 * @property {boolean} isPastLastPage - Whether the page asked for comes after the last page, as
 *   after the delete of the last plugin of the last page.
 */

/**
 * Reads an answer of the plugin list, whatever its shape.
 *
 * @param {Object} [params]
 * @param {unknown} [params.response] - Answer of the API.
 * @param {number} [params.page] - Page that was asked for.
 * @returns {ListAnswer} The page, with no plugin for an answer that holds no list.
 * @example
 * readListAnswer({ response: { data: [], count: 25, currentPage: 4, numberPages: 3 }, page: 4 });
 * // { plugins: [], count: 25, pageCount: 3, currentPage: 4, isPastLastPage: true }
 */
export const readListAnswer = ({ response, page } = {}) => {
  const {
    data, count, currentPage, numberPages
  } = response && typeof response === 'object' ? response : {};
  const pageCount = readPageCount(numberPages);
  const hasPages = pageCount > UNKNOWN_PAGE_COUNT;

  return {
    plugins: Array.isArray(data) ? data : NO_PLUGINS,
    count: readCount(count),
    pageCount,
    currentPage: readLoadedPage({ loadedPage: currentPage, page }),
    isPastLastPage: hasPages && page > pageCount
  };
};
