// Constants
import {
  DEFAULT_THEME, THEME, THEME_ATTRIBUTE, THEME_STORAGE_KEY
} from './constants';

/** Every theme of the site */
const THEMES = Object.values(THEME);

/**
 * Tells whether a value names one of the themes of the site, exactly: `'Light'` or `' light'` do
 * not.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} True for one of the values of `THEME`.
 */
const isTheme = value => THEMES.includes(value);

/**
 * Gives the theme a value names, or the default theme for any other value, such as a missing or
 * corrupted entry of the storage.
 *
 * @param {unknown} value - Value to read, such as an attribute or a stored entry.
 * @returns {string} One of the values of `THEME`.
 */
const toTheme = value => (isTheme(value) ? value : DEFAULT_THEME);

/**
 * Gives the theme that the theme button switches to: light from dark, dark from light.
 *
 * @param {unknown} theme - Theme shown; any other value counts as the default theme.
 * @returns {string} The other value of `THEME`.
 */
const getOtherTheme = theme => (toTheme(theme) === THEME.DARK ? THEME.LIGHT : THEME.DARK);

/**
 * Reads the theme the page shows, from the attribute of its root element.
 *
 * @param {Element} [root] - Root element of the page. @default document.documentElement
 * @returns {string} One of the values of `THEME`: the default theme when the attribute is missing
 *   or names no theme, or without a root element.
 */
const readDocumentTheme = (root = document.documentElement) => (
  toTheme(root?.getAttribute?.(THEME_ATTRIBUTE))
);

/**
 * Shows a theme on the page and keeps it in the storage for the next visits, which
 * public/theme-init.js reads before the first paint.
 *
 * @param {Object} params
 * @param {unknown} params.theme - Theme to show; any other value shows the default theme.
 * @param {Element} [params.root] - Root element of the page. @default document.documentElement
 * @param {() => Storage} [params.getStorage] - Gives the local storage; reading it may throw when
 *   the browser blocks the storage, which keeps the theme for this page only.
 *   @default () => window.localStorage
 * @returns {string} The theme shown.
 */
const applyTheme = ({
  theme, root = document.documentElement, getStorage = () => window.localStorage
}) => {
  const shownTheme = toTheme(theme);
  root.setAttribute(THEME_ATTRIBUTE, shownTheme);

  try {
    getStorage().setItem(THEME_STORAGE_KEY, shownTheme);
  } catch {
    // A blocked or full storage keeps the theme for this page only: the next visit starts dark
  }

  return shownTheme;
};

export {
  applyTheme, getOtherTheme, isTheme, readDocumentTheme, toTheme
};
