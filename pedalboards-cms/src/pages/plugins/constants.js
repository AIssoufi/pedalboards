/** Number of plugins on one page of the list */
export const PAGE_SIZE = 10;

/** Page that the list shows first */
export const FIRST_PAGE = 1;

/**
 * Number of pages of the list before its first page is loaded, or when an answer gives no valid
 * count
 */
export const UNKNOWN_PAGE_COUNT = 0;

/** Plugins of a list that has none, or whose answer gives no list */
export const NO_PLUGINS = [];

/** Parameter of the address that holds the searched text */
export const QUERY_PARAMETER = 'q';

/** Parameter of the address that holds the page of the list */
export const PAGE_PARAMETER = 'page';

/** Search and page of a list read from no address: no search, on the first page */
export const NO_LIST_QUERY = Object.freeze({ text: '', query: '', page: FIRST_PAGE });

/**
 * Fields of a plugin that the search reads, each sent as a filter of the API, which keeps the
 * plugins where one of them holds the text: the title shown (label or name), the brand and the id
 */
export const SEARCHED_FIELDS = ['label', 'name', 'brand', 'id'];

/** Small title above the title of the page */
export const PAGE_EYEBROW = 'Library';

/** Title of the page */
export const PAGE_TITLE = 'Plugins';

/** Visible text of the link to the form that adds a plugin */
export const ADD_PLUGIN_TEXT = 'Add a plugin';

/** State of the API, which the API tile shows: checked while the first counts load */
export const API_STATUS = Object.freeze({
  CHECKING: 'checking',
  CONNECTED: 'connected',
  UNREACHABLE: 'unreachable'
});

/** Counts of the catalogue before they load, or when the API cannot be reached */
export const NO_CATALOGUE_STATS = Object.freeze({
  pluginCount: 0, brandCount: 0, categoryCount: 0
});

/** Page of the list before it loads, or when its answer gives nothing usable */
export const EMPTY_LIST_PAGE = Object.freeze({
  plugins: NO_PLUGINS, count: 0, pageCount: UNKNOWN_PAGE_COUNT, currentPage: FIRST_PAGE
});

/** Accessible name of the card that holds the search, the table and the pagination */
export const LIST_LABEL = 'Plugin list';

/** Search input of the list, which takes the focus once a deleted row leaves */
export const SEARCH_INPUT_SELECTOR = 'input[type="search"]';

/** Status of the list while a page without rows loads, read by screen readers */
export const LOADING_TEXT = 'Loading the plugins…';

/** Accessible name of the search field */
export const SEARCH_LABEL = 'Search the plugins';

/** Hint of the search field, which tells the fields it reads */
export const SEARCH_PLACEHOLDER = 'Search by name, brand or id';
