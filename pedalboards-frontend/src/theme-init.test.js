// Dependencies
import { readFileSync } from 'node:fs';

// Constants
import {
  THEME, THEME_ATTRIBUTE, THEME_COLOR, THEME_COLOR_SELECTOR, THEME_STORAGE_KEY
} from './utils/theme/constants';

/** Path of the script, as index.html loads it from the root of the site */
const INIT_SCRIPT_PATHNAME = '/theme-init.js';

const readProjectFile = relativePath => (
  readFileSync(new URL(relativePath, import.meta.url), 'utf8')
);

const INIT_SCRIPT = readProjectFile(`../public${INIT_SCRIPT_PATHNAME}`);

/**
 * Runs public/theme-init.js on the page of the test, in the global scope, as the browser runs a
 * classic script while it parses the <head>: an indirect eval.
 */
const runInitScript = () => (0, eval)(INIT_SCRIPT);

const readShownTheme = () => document.documentElement.getAttribute(THEME_ATTRIBUTE);

/**
 * Puts the theme-color tag of index.html in the <head> of the page of the test, with no color, so
 * that each test sees the color the script writes.
 */
const addThemeColorTag = () => {
  const tag = document.createElement('meta');
  tag.setAttribute('name', 'theme-color');
  tag.setAttribute('content', '');
  document.head.append(tag);
};

const readBarColor = () => (
  document.querySelector(THEME_COLOR_SELECTOR)?.getAttribute('content') ?? null
);

describe('the theme script of public/', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
    document.querySelectorAll(THEME_COLOR_SELECTOR).forEach(tag => tag.remove());
  });

  it('shows the dark theme when nothing is saved', () => {
    runInitScript();

    expect(readShownTheme()).toBe(THEME.DARK);
  });

  it('shows the dark theme when nothing is saved, even if the system prefers light', () => {
    window.matchMedia = vi.fn(() => ({ matches: true }));

    runInitScript();

    expect(readShownTheme()).toBe(THEME.DARK);
    delete window.matchMedia;
  });

  it.each(Object.values(THEME))('shows the saved %s theme', (theme) => {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);

    runInitScript();

    expect(readShownTheme()).toBe(theme);
  });

  it.each(['Light', ' light', 'blue', '', 'null'])(
    'shows the dark theme for the saved value %j',
    (value) => {
      window.localStorage.setItem(THEME_STORAGE_KEY, value);

      runInitScript();

      expect(readShownTheme()).toBe(THEME.DARK);
    }
  );

  it('shows the dark theme when the storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });

    expect(runInitScript).not.toThrow();
    expect(readShownTheme()).toBe(THEME.DARK);
  });

  it('leaves no variable in the global scope', () => {
    runInitScript();

    expect(() => (0, eval)('theme')).toThrow(ReferenceError);
    expect(() => (0, eval)('themeColors')).toThrow(ReferenceError);
    expect(() => (0, eval)('themeColorTag')).toThrow(ReferenceError);
  });

  describe('the browser bar', () => {
    beforeEach(addThemeColorTag);

    it('gives the bar the page color of the dark theme when nothing is saved', () => {
      runInitScript();

      expect(readBarColor()).toBe(THEME_COLOR[THEME.DARK]);
    });

    it.each(Object.values(THEME))('gives the bar the page color of the saved %s theme', (theme) => {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);

      runInitScript();

      expect(readBarColor()).toBe(THEME_COLOR[theme]);
    });

    it.each(['Light', 'blue', ''])(
      'gives the bar the page color of the dark theme for the saved value %j',
      (value) => {
        window.localStorage.setItem(THEME_STORAGE_KEY, value);

        runInitScript();

        expect(readBarColor()).toBe(THEME_COLOR[THEME.DARK]);
      }
    );

    it('gives the bar the page color of the dark theme when the storage is blocked', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      });

      runInitScript();

      expect(readBarColor()).toBe(THEME_COLOR[THEME.DARK]);
    });
  });

  it('still shows the theme on a page without the theme-color tag', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, THEME.LIGHT);

    expect(runInitScript).not.toThrow();
    expect(readShownTheme()).toBe(THEME.LIGHT);
    expect(readBarColor()).toBeNull();
  });
});

describe('the loading of the theme script', () => {
  const page = new DOMParser().parseFromString(readProjectFile('../index.html'), 'text/html');
  const scripts = [...page.querySelectorAll('script')];
  const initScript = scripts.find(script => script.getAttribute('src') === INIT_SCRIPT_PATHNAME);

  it('loads it in the <head>', () => {
    expect(initScript?.parentElement).toBe(page.head);
  });

  it('runs it before the first paint: a classic script, neither deferred nor async', () => {
    expect(initScript.hasAttribute('type')).toBe(false);
    expect(initScript.hasAttribute('defer')).toBe(false);
    expect(initScript.hasAttribute('async')).toBe(false);
  });

  it('runs it before the scripts of the app', () => {
    const appScript = scripts.find(script => script.getAttribute('type') === 'module');

    expect(scripts.indexOf(initScript)).toBeLessThan(scripts.indexOf(appScript));
  });
});
