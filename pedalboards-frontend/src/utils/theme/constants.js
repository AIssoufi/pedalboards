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

/** Selector of the <meta> tag of index.html whose color phone browsers give their address bar */
export const THEME_COLOR_SELECTOR = 'meta[name="theme-color"]';

/**
 * Color of the browser bar in each theme: the page color, `--pb-bg` of src/styles/tokens.css, so
 * that the bar continues the page. Literals, since public/theme-init.js sets the bar before the
 * stylesheets load: it writes the same colors, which src/theme-init.test.js checks, and
 * src/theme-color.test.js checks them against the tokens. The manifest keeps the dark one for the
 * installed app
 */
export const THEME_COLOR = Object.freeze({
  [THEME.DARK]: '#0C0C0E',
  [THEME.LIGHT]: '#F5F4F0'
});
