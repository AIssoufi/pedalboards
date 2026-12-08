/** HTTP status that the API answers for an id that names no plugin. */
const NOT_FOUND_STATUS = 404;

/** Most plugins that pair well with the plugin of the page. */
const MAX_RELATED_COUNT = 4;

/** Plugins read for those that pair well: one more, as the plugin of the page may be among them. */
const RELATED_PAGE_SIZE = MAX_RELATED_COUNT + 1;

/** No plugin that pairs well, the same list on each render. */
const NO_RELATED_PLUGINS = Object.freeze([]);

/** Read by the status region of the page while the plugin of its route is fetched. */
const LOADING_STATUS_TEXT = 'Loading the plugin';

/**
 * Time a live region that mounts with the page stays empty, so that assistive technologies meet
 * it before it reads a text, as React Aria waits before the first text of its live region.
 */
const LIVE_REGION_SETTLE_DELAY_MS = 100;

export {
  LIVE_REGION_SETTLE_DELAY_MS, LOADING_STATUS_TEXT, MAX_RELATED_COUNT, NO_RELATED_PLUGINS,
  NOT_FOUND_STATUS, RELATED_PAGE_SIZE
};
