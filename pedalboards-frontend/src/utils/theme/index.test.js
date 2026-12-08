// Constants
import {
  DEFAULT_THEME, THEME, THEME_ATTRIBUTE, THEME_COLOR, THEME_COLOR_SELECTOR, THEME_STORAGE_KEY
} from './constants';

import {
  applyTheme, applyThemeColor, getOtherTheme, isTheme, readDocumentTheme, toTheme
} from './index';

// Values that name no theme: a wrong case, spaces, an empty or a missing value, other types
const BAD_VALUES = ['Light', ' light', 'DARK', 'blue', '', null, undefined, 0, true, {}, ['light']];

/**
 * Builds an in-memory storage with the Storage method the helper calls.
 *
 * @returns {{ setItem: Function, values: Map<string, string> }} The storage and its entries.
 */
const createStorage = () => {
  const values = new Map();
  return {
    values,
    setItem: vi.fn((key, value) => values.set(key, value))
  };
};

/**
 * Builds a root element whose <head> holds the theme-color tag of index.html, with no color.
 *
 * @returns {{ root: HTMLElement, tag: HTMLMetaElement }} The root element and its tag.
 */
const createPageWithThemeColor = () => {
  const root = document.createElement('html');
  const head = document.createElement('head');
  const tag = document.createElement('meta');
  tag.setAttribute('name', 'theme-color');
  tag.setAttribute('content', '');
  head.append(tag);
  root.append(head);
  return { root, tag };
};

describe('isTheme', () => {
  it.each(Object.values(THEME))('accepts %s', (theme) => {
    expect(isTheme(theme)).toBe(true);
  });

  it.each(BAD_VALUES)('refuses %j', (value) => {
    expect(isTheme(value)).toBe(false);
  });
});

describe('toTheme', () => {
  it.each(Object.values(THEME))('keeps %s', (theme) => {
    expect(toTheme(theme)).toBe(theme);
  });

  it.each(BAD_VALUES)('gives the default theme for %j', (value) => {
    expect(toTheme(value)).toBe(DEFAULT_THEME);
  });

  it('defaults to dark', () => {
    expect(DEFAULT_THEME).toBe(THEME.DARK);
  });
});

describe('getOtherTheme', () => {
  it('switches dark to light and light to dark', () => {
    expect(getOtherTheme(THEME.DARK)).toBe(THEME.LIGHT);
    expect(getOtherTheme(THEME.LIGHT)).toBe(THEME.DARK);
  });

  it.each(BAD_VALUES)('switches %j, read as the default theme, to light', (value) => {
    expect(getOtherTheme(value)).toBe(THEME.LIGHT);
  });
});

describe('readDocumentTheme', () => {
  afterEach(() => {
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  });

  it('reads the theme of the root element of the page', () => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, THEME.LIGHT);

    expect(readDocumentTheme()).toBe(THEME.LIGHT);
  });

  it('gives the default theme without the attribute', () => {
    expect(readDocumentTheme()).toBe(DEFAULT_THEME);
  });

  it('gives the default theme for an attribute that names no theme', () => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, 'blue');

    expect(readDocumentTheme()).toBe(DEFAULT_THEME);
  });

  it.each([null, {}, 'html'])('gives the default theme for the root %j', (root) => {
    expect(readDocumentTheme(root)).toBe(DEFAULT_THEME);
  });
});

describe('applyThemeColor', () => {
  it.each(Object.values(THEME))('gives the bar the page color of the %s theme', (theme) => {
    const { root, tag } = createPageWithThemeColor();

    expect(applyThemeColor({ theme, root })).toBe(THEME_COLOR[theme]);
    expect(tag.getAttribute('content')).toBe(THEME_COLOR[theme]);
  });

  it('follows each switch of the theme', () => {
    const { root, tag } = createPageWithThemeColor();

    applyThemeColor({ theme: THEME.LIGHT, root });
    applyThemeColor({ theme: THEME.DARK, root });

    expect(tag.getAttribute('content')).toBe(THEME_COLOR[THEME.DARK]);
  });

  it.each(BAD_VALUES)('gives the bar the color of the default theme for %j', (value) => {
    const { root, tag } = createPageWithThemeColor();

    expect(applyThemeColor({ theme: value, root })).toBe(THEME_COLOR[DEFAULT_THEME]);
    expect(tag.getAttribute('content')).toBe(THEME_COLOR[DEFAULT_THEME]);
  });

  it('leaves a page without the tag as it is', () => {
    const root = document.createElement('html');

    expect(applyThemeColor({ theme: THEME.LIGHT, root })).toBeNull();
    expect(root.innerHTML).toBe('');
  });

  it.each([null, {}, 'html'])('does nothing for the root %j', (root) => {
    expect(applyThemeColor({ theme: THEME.LIGHT, root })).toBeNull();
  });

  it('defaults to the root element of the page', () => {
    const { tag } = createPageWithThemeColor();
    document.head.append(tag);

    applyThemeColor({ theme: THEME.LIGHT });

    expect(document.querySelector(THEME_COLOR_SELECTOR).getAttribute('content'))
      .toBe(THEME_COLOR[THEME.LIGHT]);
    tag.remove();
  });
});

describe('applyTheme', () => {
  it('gives the browser bar the page color of the theme it shows', () => {
    const { root, tag } = createPageWithThemeColor();

    applyTheme({ theme: THEME.LIGHT, root, getStorage: createStorage });

    expect(tag.getAttribute('content')).toBe(THEME_COLOR[THEME.LIGHT]);
  });

  it('shows the theme on the root element and stores it', () => {
    const root = document.createElement('html');
    const storage = createStorage();

    const shownTheme = applyTheme({ theme: THEME.LIGHT, root, getStorage: () => storage });

    expect(shownTheme).toBe(THEME.LIGHT);
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe(THEME.LIGHT);
    expect(storage.values.get(THEME_STORAGE_KEY)).toBe(THEME.LIGHT);
  });

  it.each(BAD_VALUES)('shows and stores the default theme for %j', (value) => {
    const root = document.createElement('html');
    const storage = createStorage();

    expect(applyTheme({ theme: value, root, getStorage: () => storage })).toBe(DEFAULT_THEME);
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe(DEFAULT_THEME);
    expect(storage.values.get(THEME_STORAGE_KEY)).toBe(DEFAULT_THEME);
  });

  it('still shows the theme when the storage is blocked', () => {
    const root = document.createElement('html');
    const getStorage = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };

    expect(applyTheme({ theme: THEME.LIGHT, root, getStorage })).toBe(THEME.LIGHT);
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe(THEME.LIGHT);
  });

  it('still shows the theme when the storage is full', () => {
    const root = document.createElement('html');
    const storage = {
      setItem: () => {
        throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      }
    };

    expect(applyTheme({ theme: THEME.LIGHT, root, getStorage: () => storage })).toBe(THEME.LIGHT);
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe(THEME.LIGHT);
  });

  it('defaults to the root element of the page and its local storage', () => {
    applyTheme({ theme: THEME.LIGHT });

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(THEME.LIGHT);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEME.LIGHT);

    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
    window.localStorage.removeItem(THEME_STORAGE_KEY);
  });
});
