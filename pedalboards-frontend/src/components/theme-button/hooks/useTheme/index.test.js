// Dependencies
import { act, cleanup, renderHook } from '@testing-library/react';

// Constants
import { THEME, THEME_ATTRIBUTE, THEME_STORAGE_KEY } from '../../../../utils/theme/constants';

import useTheme from './index';

const setShownTheme = (theme) => {
  document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
};

describe('useTheme', () => {
  afterEach(() => {
    // Unmounts first: resetting the theme under a mounted component would redraw it outside act
    cleanup();
    vi.restoreAllMocks();
    window.localStorage.clear();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  });

  it('gives the theme that the page shows', () => {
    setShownTheme(THEME.LIGHT);

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe(THEME.LIGHT);
  });

  it('gives the dark theme when the page names no theme', () => {
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe(THEME.DARK);
  });

  it('gives the dark theme when the page names an unknown theme', () => {
    setShownTheme('blue');

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe(THEME.DARK);
  });

  it('switches the page to the other theme at once, and saves it', () => {
    setShownTheme(THEME.DARK);
    const { result } = renderHook(() => useTheme());

    act(() => result.current.toggleTheme());

    expect(result.current.theme).toBe(THEME.LIGHT);
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(THEME.LIGHT);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEME.LIGHT);
  });

  it('switches back to dark on a second toggle', () => {
    setShownTheme(THEME.DARK);
    const { result } = renderHook(() => useTheme());

    act(() => result.current.toggleTheme());
    act(() => result.current.toggleTheme());

    expect(result.current.theme).toBe(THEME.DARK);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEME.DARK);
  });

  it('switches every component that follows the theme', () => {
    const first = renderHook(() => useTheme());
    const second = renderHook(() => useTheme());

    act(() => first.result.current.toggleTheme());

    expect(second.result.current.theme).toBe(THEME.LIGHT);
  });

  it('still switches the theme when the storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    const { result } = renderHook(() => useTheme());

    act(() => result.current.toggleTheme());

    expect(result.current.theme).toBe(THEME.LIGHT);
  });

  it('follows a theme set outside React', async () => {
    const { result } = renderHook(() => useTheme());

    // Async, so that the observer reports the change before act ends
    await act(async () => setShownTheme(THEME.LIGHT));

    expect(result.current.theme).toBe(THEME.LIGHT);
  });

  it('keeps the same toggle function across renders', () => {
    const { result, rerender } = renderHook(() => useTheme());
    const { toggleTheme } = result.current;

    rerender();

    expect(result.current.toggleTheme).toBe(toggleTheme);
  });

  it('stops following the page once unmounted', () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const { result, unmount } = renderHook(() => useTheme());
    const { toggleTheme } = result.current;

    unmount();

    expect(disconnect).toHaveBeenCalled();
    // Calls no callback of the unmounted component, which React would refuse
    expect(() => act(() => toggleTheme())).not.toThrow();
  });
});
