/** HTTP status that the API answers for an id that names no plugin. */
const NOT_FOUND_STATUS = 404;

/** Most plugins that pair well with the plugin of the page. */
const MAX_RELATED_COUNT = 4;

/** Plugins read for those that pair well: one more, as the plugin of the page may be among them. */
const RELATED_PAGE_SIZE = MAX_RELATED_COUNT + 1;

/** No plugin that pairs well, the same list on each render. */
const NO_RELATED_PLUGINS = Object.freeze([]);

/** Shown when the plugin, or the chunk of its details, fails to load. */
const LOAD_ERROR_TEXT = 'Could not load this plugin. Check your connection and try again.';

/** Read by the status region of the page while the plugin of its route is fetched. */
const LOADING_STATUS_TEXT = 'Loading the plugin';

export {
  LOAD_ERROR_TEXT,
  LOADING_STATUS_TEXT,
  MAX_RELATED_COUNT,
  NO_RELATED_PLUGINS,
  NOT_FOUND_STATUS,
  RELATED_PAGE_SIZE
};
