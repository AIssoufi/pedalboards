/**
 * Reloads the page, the only way out of a failure that the page keeps as long as it lives, such as
 * a chunk that did not load. A module of its own, so that a test of a page can stand in for it:
 * jsdom neither reloads nor lets a test replace `window.location`.
 *
 * @param {Object} [params]
 * @param {{ reload: () => void }} [params.location] - Location to reload, the one of the window by
 *   default.
 * @example
 * <LoadError text={LOAD_ERROR_TEXT} onRetry={reloadPage} />
 */
const reloadPage = ({ location = window.location } = {}) => {
  location.reload();
};

export { reloadPage };
