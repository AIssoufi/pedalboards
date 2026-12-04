/** Number of plugins asked on each page when a caller gives none. */
export const DEFAULT_PAGE_SIZE = 10;

/**
 * Answer of an empty list, as the API gives it: what "Favourites only" lists without a favourite,
 * which the API cannot be asked for.
 */
export const EMPTY_PLUGINS_ANSWER = Object.freeze({
  data: Object.freeze([]), count: 0, currentPage: 1, numberPages: 0
});
