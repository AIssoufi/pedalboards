// Constants
import {
  DEFAULT_THEME, THEME, THEME_ATTRIBUTE, THEME_COLOR, THEME_COLOR_SELECTOR, THEME_STORAGE_KEY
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
 * Gives the address bar of phone browsers the page color of a theme, through the `theme-color` tag
 * of the page, which the browsers read again when it changes. A page without the tag is left as
 * it is.
 *
 * @param {Object} params
 * @param {unknown} params.theme - Theme shown; any other value counts as the default theme.
 * @param {Element} [params.root] - Root element of the page, which holds the tag in its <head>.
 *   @default document.documentElement
 * @returns {string | null} The color given to the bar, or null without the tag.
 */
const applyThemeColor = ({ theme, root = document.documentElement }) => {
  const themeColorTag = root?.querySelector?.(THEME_COLOR_SELECTOR);

  if (!themeColorTag) {
    return null;
  }

  const color = THEME_COLOR[toTheme(theme)];
  themeColorTag.setAttribute('content', color);
  return color;
};

/**
 * Shows a theme on the page, gives the browser bar its color, and keeps the theme in the storage
 * for the next visits, which public/theme-init.js reads before the first paint.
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
  applyThemeColor({ theme: shownTheme, root });

  try {
    getStorage().setItem(THEME_STORAGE_KEY, shownTheme);
  } catch {
    // A blocked or full storage keeps the theme for this page only: the next visit starts dark
  }

  return shownTheme;
};

export {
  applyTheme, applyThemeColor, getOtherTheme, isTheme, readDocumentTheme, toTheme
};
