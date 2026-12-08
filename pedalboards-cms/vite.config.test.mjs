// Dependencies
import { join } from 'node:path';
import { compileString } from 'sass';

// Configuration
import config from './vite.config.mjs';

// The options that Vite gives Sass for each stylesheet of the admin, in the build and the dev
// server
const SASS_OPTIONS = config.css.preprocessorOptions.scss;
// Folder of the stylesheets, from which they load the partials of src/styles. A path rather than a
// URL, which jsdom would resolve against the address of its page
const STYLES_ROOT = join(import.meta.dirname, 'src');
// A stylesheet that loads a partial as a module and reads one of its variables, as the admin does
const MODULE_STYLESHEET = `@use 'styles/layout' as *;
@media (max-width: $phone-max-width) { .form { display: block; } }`;
const MODULE_CSS = '@media (max-width: 480px) {\n  .form {\n    display: block;\n  }\n}';
// One stylesheet per deprecated feature of Sass, with the page of the deprecation that the error
// links to
const DEPRECATED_STYLESHEETS = [
  {
    feature: '@import',
    code: "@import 'styles/layout';",
    page: 'sass-lang.com/d/import'
  },
  {
    feature: 'a global built-in function',
    code: '.half { width: percentage(0.5); }',
    page: 'sass-lang.com/d/import'
  },
  {
    feature: 'a division with a slash',
    code: '.half { width: (10px / 2); }',
    page: 'sass-lang.com/d/slash-div'
  }
];
// A stylesheet without Sass, which needs no module
const PLAIN_STYLESHEET = '.plain {\n  color: var(--pb-text);\n}';
const EMPTY_STYLESHEET = '';

/**
 * Compiles a stylesheet with the options of the admin.
 *
 * @param {string} code - The Sass code of the stylesheet.
 * @returns {string} The CSS it compiles to.
 */
const compile = code => compileString(code, { ...SASS_OPTIONS, loadPaths: [STYLES_ROOT] }).css;

describe('vite.config.mjs', () => {
  describe('Sass deprecations', () => {
    it('compiles a stylesheet that loads a partial with @use', () => {
      expect(compile(MODULE_STYLESHEET)).toBe(MODULE_CSS);
    });

    it('compiles a stylesheet without Sass as it is', () => {
      expect(compile(PLAIN_STYLESHEET)).toBe(PLAIN_STYLESHEET);
    });

    it('compiles an empty stylesheet to nothing', () => {
      expect(compile(EMPTY_STYLESHEET)).toBe(EMPTY_STYLESHEET);
    });

    it.each(DEPRECATED_STYLESHEETS)('fails on $feature rather than warning', ({ code, page }) => {
      expect(() => compile(code)).toThrow(page);
    });
  });
});
