// Dependencies
import { useCallback, useSyncExternalStore } from 'react';

/**
 * Tells whether the browser can answer media queries: jsdom and some old browsers cannot.
 *
 * @returns {boolean} True when `window.matchMedia` exists.
 */
const canMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/**
 * Tells whether a media query matches, and renders again when it starts or stops matching, such
 * as when the window is resized. It reads false where the browser cannot answer media queries.
 *
 * @param {string} query - Media query, such as `(max-width: 959px)`.
 * @returns {boolean} Whether the query matches.
 * @example
 * const isNarrow = useMediaQuery('(max-width: 959px)');
 */
const useMediaQuery = (query) => {
  const subscribe = useCallback((onChange) => {
    if (!canMatchMedia()) return () => {};

    const mediaList = window.matchMedia(query);
    mediaList.addEventListener('change', onChange);
    return () => mediaList.removeEventListener('change', onChange);
  }, [query]);
  const getSnapshot = () => canMatchMedia() && window.matchMedia(query).matches;

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
};

export default useMediaQuery;
