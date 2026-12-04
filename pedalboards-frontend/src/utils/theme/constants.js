/** Themes of the site: the values of the `data-theme` attribute of <html> */
export const THEME = Object.freeze({
  DARK: 'dark',
  LIGHT: 'light'
});

/** Theme of a visitor who never picked one: dark, whatever the system prefers */
export const DEFAULT_THEME = THEME.DARK;

/**
 * Key of localStorage that keeps the theme the visitor picked. public/theme-init.js, which Vite
 * copies without bundling it, writes the same key as a literal; src/theme-init.test.js checks both
 */
export const THEME_STORAGE_KEY = 'pb-theme';

/** Attribute of <html> naming the theme shown, which the tokens of src/styles/tokens.css read */
export const THEME_ATTRIBUTE = 'data-theme';
