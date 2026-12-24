// Dependencies
import { vi } from 'vitest';

/**
 * Stands in for `window.matchMedia`, which jsdom does not have, with one media list whose matching
 * the test changes, whatever the query. The test takes it away with `delete window.matchMedia`.
 *
 * @param {boolean} matches - Whether the query matches at first.
 * @returns {{ setMatches: (next: boolean) => void, listenerCount: () => number }} Changes the
 *   matching, telling the listeners, and counts the listeners.
 * @example
 * const { setMatches } = mockMatchMedia(false);
 * act(() => setMatches(true));
 */
const mockMatchMedia = (matches) => {
  const listeners = new Set();
  const mediaList = {
    matches,
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener)
  };
  window.matchMedia = vi.fn(() => mediaList);

  return {
    setMatches: (next) => {
      mediaList.matches = next;
      listeners.forEach(listener => listener());
    },
    listenerCount: () => listeners.size
  };
};

export { mockMatchMedia };
