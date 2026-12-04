// Constants
import { LIBRARY_NOUNS, RESULT_NOUNS } from './constants';

// Utils
import { isPageCount, isPageNumber } from '../../../utils/page';

/**
 * Builds the count line of the catalogue, such as "50 plugins in the library, page 1 of 5".
 *
 * @param {Object} [params]
 * @param {unknown} params.pluginCount - Number of plugins of the results, on all their pages.
 * @param {unknown} params.page - Page shown.
 * @param {unknown} params.pageCount - Number of pages of the results.
 * @param {boolean} [params.isNarrowed=false] - Whether a search or a filter narrows the plugins,
 *   which then read as results.
 * @returns {{ count: string, text: string }} The count, in bold in the line, and the words after
 *   it, with the page when the results take several pages. A count that is not a whole number
 *   from 0 reads as 0.
 * @example
 * buildCountLine({ pluginCount: 3, page: 1, pageCount: 1, isNarrowed: true });
 * // { count: '3', text: 'results' }
 */
export const buildCountLine = ({
  pluginCount, page, pageCount, isNarrowed = false
} = {}) => {
  const count = isPageCount(pluginCount) ? pluginCount : 0;
  const nouns = isNarrowed ? RESULT_NOUNS : LIBRARY_NOUNS;
  const noun = count === 1 ? nouns.ONE : nouns.OTHER;
  const hasSeveralPages = isPageCount(pageCount) && pageCount > 1 && isPageNumber(page);
  const pageText = hasSeveralPages ? `, page ${Math.min(page, pageCount)} of ${pageCount}` : '';

  return { count: String(count), text: `${noun}${pageText}` };
};
