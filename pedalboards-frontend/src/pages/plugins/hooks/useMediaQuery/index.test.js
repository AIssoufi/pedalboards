// Dependencies
import { act, renderHook } from '@testing-library/react';

// Hooks
import useMediaQuery from '.';

const QUERY = '(max-width: 959px)';

/**
 * Stands in for `window.matchMedia`, with one media list whose matching the test changes.
 *
 * @param {boolean} matches - Whether the query matches at first.
 * @returns {{ setMatches: (next: boolean) => void, listenerCount: () => number }} Changes the
 *   matching, telling the listeners, and counts the listeners.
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

afterEach(() => {
  delete window.matchMedia;
});

it('reads false where the browser cannot answer media queries', () => {
  const { result } = renderHook(() => useMediaQuery(QUERY));

  expect(result.current).toBe(false);
});

it.each([true, false])('reads whether the query matches: %j', (matches) => {
  mockMatchMedia(matches);

  const { result } = renderHook(() => useMediaQuery(QUERY));

  expect(result.current).toBe(matches);
  expect(window.matchMedia).toHaveBeenCalledWith(QUERY);
});

it('renders again when the query starts and stops matching', () => {
  const { setMatches } = mockMatchMedia(false);
  const { result } = renderHook(() => useMediaQuery(QUERY));

  act(() => setMatches(true));
  expect(result.current).toBe(true);

  act(() => setMatches(false));
  expect(result.current).toBe(false);
});

it('stops listening once unmounted', () => {
  const { listenerCount } = mockMatchMedia(false);
  const { unmount } = renderHook(() => useMediaQuery(QUERY));
  expect(listenerCount()).toBe(1);

  unmount();

  expect(listenerCount()).toBe(0);
});
