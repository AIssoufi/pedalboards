// Constants
import {
  FIRST_PAGE,
  LOADING_TEXT,
  NO_LIST_QUERY,
  PAGE_PARAMETER,
  QUERY_PARAMETER,
  SEARCHED_FIELDS,
  UNKNOWN_PAGE_COUNT
} from './constants';

/** Digits alone, the only page parameter that names a page */
const PAGE_PATTERN = /^\d+$/;

/**
 * @typedef {object} ListQuery
 * @property {string} text - Searched text as typed, which the search field shows.
 * @property {string} query - Searched text, trimmed, empty without a search.
 * @property {number} page - Page of the list, from FIRST_PAGE.
 */

/**
 * Reads a count of plugins: a whole number of zero or more.
 *
 * @param {unknown} value - Count given by the API.
 * @returns {number} The count, or 0 for any other value.
 * @example
 * readCount(50); // 50
 * readCount('50'); // 0
 */
export const readCount = value => (Number.isInteger(value) && value >= 0 ? value : 0);

/**
 * Reads the number of pages that an answer of the list gives: a whole number of zero or more,
 * otherwise an unknown count.
 *
 * @param {unknown} numberPages - Number of pages given by the answer.
 * @returns {number} The number of pages, or UNKNOWN_PAGE_COUNT for any other value.
 * @example
 * readPageCount(3); // 3
 * readPageCount('3'); // 0
 */
export const readPageCount = numberPages => {
  const isPageCount = Number.isInteger(numberPages) && numberPages >= UNKNOWN_PAGE_COUNT;

  return isPageCount ? numberPages : UNKNOWN_PAGE_COUNT;
};

/**
 * Reads the page that an answer of the list says it loaded: a whole number from the first page,
 * otherwise the page that was asked for.
 *
 * @param {Object} [params]
 * @param {unknown} [params.loadedPage] - Page given by the answer.
 * @param {number} [params.page] - Page that was asked for.
 * @returns {number} The loaded page, or the page asked for when the answer gives no page.
 * @example
 * readLoadedPage({ loadedPage: 2, page: 3 }); // 2
 * readLoadedPage({ loadedPage: null, page: 3 }); // 3
 */
export const readLoadedPage = ({ loadedPage, page } = {}) => {
  const isPage = Number.isInteger(loadedPage) && loadedPage >= FIRST_PAGE;

  return isPage ? loadedPage : page;
};

/**
 * Reads the page parameter of the address.
 *
 * @param {unknown} value - Value of the parameter.
 * @returns {number} The page it names, or FIRST_PAGE for a value that names none.
 * @example
 * readPageParameter('3'); // 3
 * readPageParameter('0'); // 1
 * readPageParameter('2.5'); // 1
 */
export const readPageParameter = value => {
  const isPageText = typeof value === 'string' && PAGE_PATTERN.test(value);
  const page = isPageText ? Number(value) : FIRST_PAGE;
  const isPage = Number.isSafeInteger(page) && page >= FIRST_PAGE;

  return isPage ? page : FIRST_PAGE;
};

/**
 * Reads the search and the page of the list from the parameters of the address.
 *
 * @param {unknown} searchParams - Parameters of the address.
 * @returns {ListQuery} The search as typed and trimmed, and the page, or no search on the first
 *   page for anything other than URLSearchParams.
 * @example
 * readListQuery(new URLSearchParams('q=gate%20&page=2'));
 * // { text: 'gate ', query: 'gate', page: 2 }
 */
export const readListQuery = searchParams => {
  if (!(searchParams instanceof URLSearchParams)) return NO_LIST_QUERY;

  const text = searchParams.get(QUERY_PARAMETER) ?? '';

  return {
    text,
    query: text.trim(),
    page: readPageParameter(searchParams.get(PAGE_PARAMETER))
  };
};

/**
 * Writes the search and the page of the list as parameters of the address. The search keeps its
 * spaces, so that the field that shows it lets the owner type one between two words. A search of
 * spaces alone and the first page are left out, so that the plain list keeps its plain address.
 *
 * @param {Object} [params]
 * @param {unknown} [params.text] - Searched text as typed.
 * @param {unknown} [params.page] - Page of the list.
 * @returns {URLSearchParams} The parameters.
 * @example
 * toListSearchParams({ text: 'gate ', page: 2 }).toString(); // 'q=gate+&page=2'
 * toListSearchParams({ text: ' ', page: 1 }).toString(); // ''
 */
export const toListSearchParams = ({ text, page } = {}) => {
  const searchParams = new URLSearchParams();
  const isSearch = typeof text === 'string' && text.trim() !== '';
  const isLaterPage = Number.isInteger(page) && page > FIRST_PAGE;

  if (isSearch) searchParams.set(QUERY_PARAMETER, text);
  if (isLaterPage) searchParams.set(PAGE_PARAMETER, String(page));

  return searchParams;
};

/**
 * Gives the filters of the API that search a text in every searched field.
 *
 * @param {unknown} query - Searched text.
 * @returns {URLSearchParams} One parameter per field of SEARCHED_FIELDS, each holding the trimmed
 *   text; none without a text other than spaces.
 * @example
 * toFilterParams('gate').toString(); // 'label=gate&name=gate&brand=gate&id=gate'
 */
export const toFilterParams = query => {
  const trimmedQuery = typeof query === 'string' ? query.trim() : '';
  if (!trimmedQuery) return new URLSearchParams();

  return new URLSearchParams(SEARCHED_FIELDS.map(field => [field, trimmedQuery]));
};

/**
 * Gives the count shown beside the search: the plugins of the catalogue, or the results of a
 * search.
 *
 * @param {Object} [params]
 * @param {unknown} [params.count] - Number of plugins of the list.
 * @param {unknown} [params.query] - Searched text, trimmed.
 * @returns {string} The count and its noun, singular for one, such as "50 plugins" or
 *   "1 result"; 0 for a count that is not a whole number of zero or more.
 * @example
 * toCountText({ count: 50, query: '' }); // '50 plugins'
 * toCountText({ count: 1, query: 'gate' }); // '1 result'
 */
export const toCountText = ({ count, query } = {}) => {
  const shownCount = readCount(count);
  const isSearch = typeof query === 'string' && query.trim() !== '';
  const noun = isSearch ? 'result' : 'plugin';
  const isOne = shownCount === 1;

  return `${shownCount.toLocaleString('en')} ${noun}${isOne ? '' : 's'}`;
};

/**
 * Gives the status beside the search: the waiting while a page without rows loads, then the
 * count of the list once an answer gave it. A failed first page shows no count, since the API
 * gave none.
 *
 * @param {Object} [params]
 * @param {boolean} [params.isLoading] - Whether a page loads.
 * @param {boolean} [params.hasLoaded] - Whether a first answer came.
 * @param {boolean} [params.hasError] - Whether the last request failed.
 * @param {unknown} [params.rowCount] - Number of rows that the table shows.
 * @param {unknown} [params.count] - Number of plugins of the list.
 * @param {unknown} [params.query] - Searched text, trimmed.
 * @returns {string} The status, such as "Loading the plugins…" or "50 plugins", or an empty text.
 * @example
 * toListStatus({ isLoading: true, rowCount: 0 }); // 'Loading the plugins…'
 * toListStatus({ hasLoaded: true, rowCount: 10, count: 50, query: '' }); // '50 plugins'
 */
export const toListStatus = ({
  isLoading, hasLoaded, hasError, rowCount, count, query
} = {}) => {
  const hasRows = Number.isInteger(rowCount) && rowCount > 0;
  const waitsForRows = isLoading === true && !hasRows;
  const failedWithoutRows = hasError === true && !hasRows;

  if (waitsForRows) return LOADING_TEXT;
  if (hasLoaded !== true || failedWithoutRows) return '';

  return toCountText({ count, query });
};
