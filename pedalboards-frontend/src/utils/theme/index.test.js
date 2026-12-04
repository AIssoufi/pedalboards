// Constants
import {
  DEFAULT_THEME, THEME, THEME_ATTRIBUTE, THEME_STORAGE_KEY
} from './constants';

import {
  applyTheme, getOtherTheme, isTheme, readDocumentTheme, toTheme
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

describe('applyTheme', () => {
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
