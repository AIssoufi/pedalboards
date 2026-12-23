// Constants
import { SYSTEM_NAMES } from '../../constants/plugin-facts';
import { PLUGINS_PATHNAME } from '../../constants/routes';
import { FIRST_PAGE } from '../page/constants';
import {
  API_ID_PARAM,
  API_LABEL_FIELD,
  API_ORDER_PARAM,
  API_SEARCH_FIELDS,
  BRAND_PARAM,
  CATEGORY_PARAM,
  DEFAULT_ORDER,
  DEFAULT_SEARCH_FIELD,
  FAVOURITES_ONLY_VALUE,
  FAVOURITES_PARAM,
  LEGACY_SEARCH_PARAMS,
  MAX_BRAND_COUNT,
  MAX_FACET_VALUE_LENGTH,
  ORDER_PARAM,
  PAGE_PARAM,
  PLUGIN_ORDERS,
  SEARCH_FIELD_PARAM,
  SEARCH_FIELDS,
  SEARCH_TEXT_PARAM,
  SYSTEM_PARAM
} from './constants';

// Utils
import { isPageCount, isPageNumber } from '../page';
import { toPluginIdList } from '../plugin-id';
import { capSearchText } from '../search-text';
import { isNonBlankText } from '../text';

/**
 * Text searched in a field of the plugins.
 *
 * @typedef {Object} CatalogueSearch
 * @property {string} field - Field searched: `name`, `brand` or `category`.
 * @property {string} text - Text searched, without spaces around it and within the limit of the
 *   API.
 */

/**
 * What the catalogue shows, as its URL holds it.
 *
 * @typedef {Object} CatalogueQuery
 * @property {CatalogueSearch | null} search - Text searched, if any.
 * @property {string | null} system - System picked among the chips, a key of SYSTEM_NAMES, if any:
 *   the plugins known to run on it match.
 * @property {string | null} category - Category picked among the chips, if any.
 * @property {Array<string>} brands - Brands ticked, a plugin of any of them matching.
 * @property {boolean} favouritesOnly - Whether the catalogue lists the favourites only.
 * @property {string} order - Sort, one of PLUGIN_ORDERS.
 * @property {number} page - Number of the page shown, from 1.
 * @property {Array<string>} [favouriteIds] - Ids of the favourites, which the browser keeps and the
 *   URL never holds: the API lists them when `favouritesOnly` is true.
 */

/** Query of the catalogue without a search, a filter or a sort, on its first page. */
const EMPTY_QUERY = Object.freeze({
  search: null,
  system: null,
  category: null,
  brands: Object.freeze([]),
  favouritesOnly: false,
  order: DEFAULT_ORDER,
  page: FIRST_PAGE
});

const SEARCH_FIELD_LIST = Object.values(SEARCH_FIELDS);
const ORDER_LIST = Object.values(PLUGIN_ORDERS);

/**
 * Tells whether a value can be a brand or a category of the filters: a text other than spaces,
 * no longer than the API takes.
 *
 * @param {unknown} value - Value read from the URL or the API.
 * @returns {boolean} True for such a text.
 * @example
 * isFacetValue('MDA'); // true
 * isFacetValue('  '); // false
 */
const isFacetValue = value => isNonBlankText(value) && value.length <= MAX_FACET_VALUE_LENGTH;

/**
 * Tells whether a value is a system that the catalogue filters on, as the URL and the API name it.
 *
 * @param {unknown} value - Value read from the URL.
 * @returns {boolean} True for a key of SYSTEM_NAMES.
 * @example
 * isSystem('windows'); // true
 * isSystem('beos'); // false
 */
const isSystem = value => SYSTEM_NAMES.has(value);

/**
 * Tells whether two brands or categories are the same, whatever the case, as the API compares
 * them.
 *
 * @param {Object} params
 * @param {string} params.first - First value.
 * @param {string} params.second - Second value.
 * @returns {boolean} True when they differ only by the case of their letters.
 * @example
 * isSameFacetValue({ first: 'mda', second: 'MDA' }); // true
 */
const isSameFacetValue = ({ first, second }) => (
  typeof first === 'string' && typeof second === 'string' && first.toLowerCase() === second.toLowerCase()
);

/**
 * Builds the search of a text in a field.
 *
 * @param {Object} params
 * @param {unknown} params.field - Field to search in. An unknown field searches the name.
 * @param {unknown} params.text - Text to search.
 * @returns {CatalogueSearch | null} The search, or null when the text is blank.
 * @example
 * createCatalogueSearch({ field: 'brand', text: ' Gx ' }); // { field: 'brand', text: 'Gx' }
 * createCatalogueSearch({ text: '  ' }); // null
 */
const createCatalogueSearch = ({ field, text } = {}) => {
  if (!isNonBlankText(text)) return null;

  const searchField = SEARCH_FIELD_LIST.includes(field) ? field : DEFAULT_SEARCH_FIELD;
  return { field: searchField, text: capSearchText(text.trim()).trimEnd() };
};

/**
 * Reads the search of the URL: `q` and `in`, or else the first parameter of a former URL.
 *
 * @param {URLSearchParams} searchParams - Parameters of the URL.
 * @returns {CatalogueSearch | null} The search, or null without one.
 */
const parseSearch = (searchParams) => {
  const search = createCatalogueSearch({
    field: searchParams.get(SEARCH_FIELD_PARAM),
    text: searchParams.get(SEARCH_TEXT_PARAM)
  });
  if (search) return search;

  const legacyEntry = [...searchParams.entries()].find(([param, value]) => (
    Object.hasOwn(LEGACY_SEARCH_PARAMS, param) && isNonBlankText(value)
  ));
  if (!legacyEntry) return null;

  const [param, text] = legacyEntry;
  return createCatalogueSearch({ field: LEGACY_SEARCH_PARAMS[param], text });
};

/**
 * Keeps the brands that the API takes, each once whatever its case, up to MAX_BRAND_COUNT.
 *
 * @param {unknown} brands - Brands to keep.
 * @returns {Array<string>} The brands, in their order.
 * @example
 * toBrandList(['MDA', 'mda', '', 'TAP']); // ['MDA', 'TAP']
 */
const toBrandList = (brands) => {
  if (!Array.isArray(brands)) return [];

  return brands
    .filter(isFacetValue)
    .reduce((kept, brand) => {
      const isKept = kept.some(keptBrand => isSameFacetValue({ first: keptBrand, second: brand }));
      return isKept ? kept : [...kept, brand];
    }, [])
    .slice(0, MAX_BRAND_COUNT);
};

/**
 * Reads the number of the page of the URL.
 *
 * @param {string | null} value - Value of the page parameter.
 * @returns {number} The page, or the first page when the value is not a page number.
 */
const parsePage = (value) => {
  const page = Number(value);
  const isValidPageNumber = value !== null && isPageNumber(page);

  return isValidPageNumber ? page : FIRST_PAGE;
};

/**
 * Reads what the catalogue shows from the query string of its URL, ignoring the values it cannot
 * use: a blank search, an unknown field, system or sort, a page that is not a page number.
 *
 * @param {unknown} search - Query string, such as `?q=Gx&in=brand&category=Delay&page=2`.
 * @returns {CatalogueQuery} The query of the catalogue.
 * @example
 * parseCatalogueSearch('?brand=MDA&brand=TAP&sort=brand');
 * // { search: null, system: null, category: null, brands: ['MDA', 'TAP'], favouritesOnly: false,
 * //   order: 'brand', page: 1 }
 */
const parseCatalogueSearch = (search) => {
  const searchParams = new URLSearchParams(typeof search === 'string' ? search : '');
  const category = searchParams.getAll(CATEGORY_PARAM).find(isFacetValue);
  const order = searchParams.get(ORDER_PARAM);

  return {
    search: parseSearch(searchParams),
    system: searchParams.getAll(SYSTEM_PARAM).find(isSystem) ?? null,
    category: category ? category.trim() : null,
    brands: toBrandList(searchParams.getAll(BRAND_PARAM).map(brand => brand.trim())),
    favouritesOnly: searchParams.getAll(FAVOURITES_PARAM).includes(FAVOURITES_ONLY_VALUE),
    order: ORDER_LIST.includes(order) ? order : DEFAULT_ORDER,
    page: parsePage(searchParams.get(PAGE_PARAM))
  };
};

/**
 * Completes a partial query with the values of a query without a search, a filter or a sort. A
 * part set to undefined takes its default too.
 *
 * @param {unknown} query - Query, partial or not.
 * @returns {CatalogueQuery} The whole query.
 */
const toWholeQuery = (query) => {
  const isObject = typeof query === 'object' && query !== null;
  const givenParts = Object.entries(isObject ? query : {}).filter(([, value]) => value !== undefined);

  return { ...EMPTY_QUERY, ...Object.fromEntries(givenParts) };
};

/**
 * Writes the query string of the catalogue, leaving out what is set to its default: no search, no
 * filter, the sort by name and the first page.
 *
 * @param {Partial<CatalogueQuery>} [query] - Query of the catalogue.
 * @returns {string} The query string, starting with `?`, or an empty string.
 * @example
 * buildCatalogueSearch({ search: { field: 'brand', text: 'Gx' }, page: 2 }); // '?q=Gx&in=brand&page=2'
 * buildCatalogueSearch(); // ''
 */
const buildCatalogueSearch = (query) => {
  const {
    search, system, category, brands, favouritesOnly, order, page
  } = toWholeQuery(query);
  const searchParams = new URLSearchParams();
  const catalogueSearch = createCatalogueSearch(search ?? {});

  if (catalogueSearch) {
    searchParams.append(SEARCH_TEXT_PARAM, catalogueSearch.text);
    if (catalogueSearch.field !== DEFAULT_SEARCH_FIELD) searchParams.append(SEARCH_FIELD_PARAM, catalogueSearch.field);
  }
  if (isSystem(system)) searchParams.append(SYSTEM_PARAM, system);
  if (isFacetValue(category)) searchParams.append(CATEGORY_PARAM, category.trim());
  toBrandList(brands).forEach(brand => searchParams.append(BRAND_PARAM, brand));
  if (favouritesOnly === true) searchParams.append(FAVOURITES_PARAM, FAVOURITES_ONLY_VALUE);
  if (ORDER_LIST.includes(order) && order !== DEFAULT_ORDER) searchParams.append(ORDER_PARAM, order);
  if (isPageNumber(page) && page !== FIRST_PAGE) searchParams.append(PAGE_PARAM, page);

  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
};

/**
 * Gives the parameters of the API for a query, but its page: the search as `filterby[<field>]`,
 * a name search searching the label too, the filters as `system`, `category` and repeated `brand`,
 * the favourites as repeated `id` when the query lists them only, and the sort as `orderby`.
 *
 * @param {Partial<CatalogueQuery>} [query] - Query of the catalogue.
 * @returns {URLSearchParams} The parameters, empty for a query without a search, a filter or a
 *   sort.
 * @example
 * toApiParams({ search: { field: 'name', text: 'Gx' } }).toString();
 * // 'filterby%5Bname%5D=Gx&filterby%5Blabel%5D=Gx'
 */
const toApiParams = (query) => {
  const {
    search, system, category, brands, favouritesOnly, favouriteIds, order
  } = toWholeQuery(query);
  const apiParams = new URLSearchParams();
  const catalogueSearch = createCatalogueSearch(search ?? {});

  if (catalogueSearch) {
    apiParams.append(`filterby[${API_SEARCH_FIELDS[catalogueSearch.field]}]`, catalogueSearch.text);
    if (catalogueSearch.field === SEARCH_FIELDS.NAME) apiParams.append(`filterby[${API_LABEL_FIELD}]`, catalogueSearch.text);
  }
  if (isSystem(system)) apiParams.append(SYSTEM_PARAM, system);
  if (isFacetValue(category)) apiParams.append(CATEGORY_PARAM, category.trim());
  toBrandList(brands).forEach(brand => apiParams.append(BRAND_PARAM, brand));
  if (favouritesOnly === true) toPluginIdList(favouriteIds).forEach(id => apiParams.append(API_ID_PARAM, id));
  if (ORDER_LIST.includes(order) && order !== DEFAULT_ORDER) apiParams.append(API_ORDER_PARAM, order);

  return apiParams;
};

/**
 * Tells whether a query lists the favourites only while there is none: the API, which reads no id
 * as no filter, cannot answer it, and its list is empty.
 *
 * @param {Partial<CatalogueQuery>} [query] - Query of the catalogue.
 * @returns {boolean} True when the query lists the favourites only, without any id.
 */
const hasNoFavouriteToList = (query) => {
  const { favouritesOnly, favouriteIds } = toWholeQuery(query);
  return favouritesOnly === true && toPluginIdList(favouriteIds).length === 0;
};

/**
 * Tells whether a query narrows the plugins, with a search or a filter, so that the count reads
 * as results rather than as the whole library.
 *
 * @param {Partial<CatalogueQuery>} [query] - Query of the catalogue.
 * @returns {boolean} True with a search, a system, a category, a brand or the favourites only.
 */
const isNarrowedQuery = (query) => {
  const {
    search, system, category, brands, favouritesOnly
  } = toWholeQuery(query);
  const hasSearch = createCatalogueSearch(search ?? {}) !== null;
  const hasFacet = isSystem(system) || isFacetValue(category) || toBrandList(brands).length > 0;

  return hasSearch || hasFacet || favouritesOnly === true;
};

/**
 * Builds the link to the catalogue showing a query, such as the plugins of a category.
 *
 * @param {Partial<CatalogueQuery>} [query] - Query of the catalogue.
 * @returns {{ pathname: string, search: string }} The location of the catalogue.
 * @example
 * buildCatalogueLink({ category: 'Delay' }); // { pathname: '/plugins', search: '?category=Delay' }
 */
const buildCatalogueLink = query => ({
  pathname: PLUGINS_PATHNAME,
  search: buildCatalogueSearch(query)
});

/**
 * Tells whether a page can be shown: a page number no higher than the count of pages.
 *
 * @param {Object} [params]
 * @param {unknown} params.page - Page asked for.
 * @param {unknown} params.pageCount - Number of pages of the results.
 * @returns {boolean} True for a page that exists.
 */
const isValidPage = ({ page, pageCount } = {}) => isPageNumber(page) && page <= pageCount;

/**
 * Gives the query string of the last page of the results, when the query asks for a page past it.
 *
 * @param {Object} [params]
 * @param {Partial<CatalogueQuery>} params.query - Query of the catalogue.
 * @param {unknown} params.pageCount - Number of pages of the results, from the answer of the API.
 * @returns {string | null} The query string of the last page, the first one for no results, or
 *   null when the page exists or the values cannot be compared.
 * @example
 * buildLastPageSearch({ query: { brands: ['MDA'], page: 9 }, pageCount: 3 }); // '?brand=MDA&page=3'
 */
const buildLastPageSearch = ({ query, pageCount } = {}) => {
  const wholeQuery = toWholeQuery(query);
  const isComparable = isPageNumber(wholeQuery.page) && isPageCount(pageCount);
  if (!isComparable) return null;

  const lastPage = Math.max(pageCount, FIRST_PAGE);
  const isPastLastPage = wholeQuery.page > lastPage;

  return isPastLastPage ? buildCatalogueSearch({ ...wholeQuery, page: lastPage }) : null;
};

export {
  EMPTY_QUERY,
  buildCatalogueLink,
  buildCatalogueSearch,
  buildLastPageSearch,
  createCatalogueSearch,
  hasNoFavouriteToList,
  isFacetValue,
  isNarrowedQuery,
  isSameFacetValue,
  isSystem,
  isValidPage,
  parseCatalogueSearch,
  toApiParams,
  toBrandList
};
