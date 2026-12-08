// Dependencies
import { readFileSync } from 'node:fs';

// Constants
import { THEME, THEME_COLOR, THEME_COLOR_SELECTOR } from './utils/theme/constants';

/** Path of the theme script, as index.html loads it from the root of the site */
const INIT_SCRIPT_PATHNAME = '/theme-init.js';

const readProjectFile = relativePath => (
  readFileSync(new URL(relativePath, import.meta.url), 'utf8')
);

/**
 * Reads the page color, `--pb-bg`, that the design tokens give a theme.
 *
 * @param {Object} params
 * @param {string} params.tokens - Text of src/styles/tokens.css.
 * @param {string} params.theme - One of the values of `THEME`.
 * @returns {string | undefined} The color, such as '#0C0C0E', or undefined when the tokens of the
 *   theme hold no page color.
 */
const readPageColor = ({ tokens, theme }) => {
  const themeRules = tokens.match(new RegExp(`\\[data-theme='${theme}'\\]\\s*\\{([^}]*)\\}`))?.[1];
  return themeRules?.match(/--pb-bg:\s*(#[0-9A-Fa-f]{6});/)?.[1];
};

describe('the color of the browser bar', () => {
  const manifest = JSON.parse(readProjectFile('../public/manifest.json'));
  const tokens = readProjectFile('./styles/tokens.css');
  const page = new DOMParser().parseFromString(readProjectFile('../index.html'), 'text/html');
  const themeColorTags = page.head.querySelectorAll(THEME_COLOR_SELECTOR);

  it('has one tag, which the theme script and the theme button set to the theme shown', () => {
    expect(themeColorTags).toHaveLength(1);
    // A tag for `(prefers-color-scheme: light)` would paint the bar light over the dark theme,
    // which a visitor who never picked a theme sees whatever the system prefers
    expect(themeColorTags[0].hasAttribute('media')).toBe(false);
  });

  it('starts with the color of the dark theme, which the installed app keeps', () => {
    expect(manifest.theme_color).toBe(THEME_COLOR[THEME.DARK]);
    expect(themeColorTags[0].getAttribute('content')).toBe(THEME_COLOR[THEME.DARK]);
  });

  it.each(Object.values(THEME))('gives the bar the page color of the %s theme', (theme) => {
    expect(THEME_COLOR[theme]).toMatch(/^#[0-9A-F]{6}$/);
    expect(THEME_COLOR[theme]).toBe(readPageColor({ tokens, theme }));
  });

  it('gives each theme its own color', () => {
    expect(THEME_COLOR[THEME.LIGHT]).not.toBe(THEME_COLOR[THEME.DARK]);
  });

  it('loads the theme script after the tag, which the script looks for', () => {
    const headElements = [...page.head.children];
    const initScript = headElements.find(
      element => element.getAttribute('src') === INIT_SCRIPT_PATHNAME
    );

    expect(headElements.indexOf(themeColorTags[0])).toBeLessThan(headElements.indexOf(initScript));
  });
});

describe('readPageColor', () => {
  it.each([
    ['no tokens', ''],
    ['no rules for the theme', "[data-theme='dark'] { --pb-bg: #0C0C0E; }"],
    ['no page color in the rules of the theme', "[data-theme='light'] { --pb-surface: #FFFFFF; }"]
  ])('reads nothing from %s', (_case, tokens) => {
    expect(readPageColor({ tokens, theme: THEME.LIGHT })).toBeUndefined();
  });
});
