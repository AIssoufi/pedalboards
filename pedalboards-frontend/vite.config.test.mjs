// Dependencies
import { join } from 'node:path';
import { compileString } from 'sass';

// Configuration
import config from './vite.config.mjs';

// The options that Vite gives Sass for each stylesheet of the site, in the build and the dev server
const SASS_OPTIONS = config.css.preprocessorOptions.scss;
// Folder of the stylesheets, from which they load the partials of src/styles. A path rather than a
// URL, which jsdom would resolve against the address of its page
const STYLES_ROOT = join(import.meta.dirname, 'src');
// A stylesheet that loads a partial as a module and reads one of its variables, as the site does
const MODULE_STYLESHEET = `@use 'styles/controls';
.button { height: controls.$button-height; }`;
const MODULE_CSS = '.button {\n  height: 44px;\n}';
// One stylesheet per deprecated feature of Sass, with the page of the deprecation that the error
// links to
const DEPRECATED_STYLESHEETS = [
  {
    feature: '@import',
    code: "@import 'styles/controls';",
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
// The values of the CI variable outside the CI, unset or empty, and those that a CI sets
const LOCAL_SETTINGS = [
  { setting: 'unset', ci: undefined },
  { setting: 'empty', ci: '' }
];
const CI_SETTINGS = [
  { setting: 'true', ci: 'true' },
  { setting: '1', ci: '1' }
];
const LOCAL_MAX_WORKERS = 2;
// The pools of Vitest that keep the modules of every test file of a worker until its memory limit
const VM_POOLS = ['vmThreads', 'vmForks'];

/**
 * Loads the configuration again, with the CI variable given, since it reads it once on import.
 *
 * @param {string | undefined} ci - Value of the CI variable, undefined to unset it.
 * @returns {Promise<import('vite').UserConfig>} The configuration.
 */
const loadConfig = async ci => {
  vi.stubEnv('CI', ci);
  vi.resetModules();
  const { default: freshConfig } = await import('./vite.config.mjs');

  return freshConfig;
};

/**
 * Compiles a stylesheet with the options of the site.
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

  describe('test workers', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it.each(LOCAL_SETTINGS)(
      'runs 2 test files at once outside the CI, CI $setting',
      async ({ ci }) => {
        expect((await loadConfig(ci)).test.maxWorkers).toBe(LOCAL_MAX_WORKERS);
      }
    );

    it.each(CI_SETTINGS)(
      'keeps the number of workers of Vitest in the CI, CI $setting',
      async ({ ci }) => {
        expect((await loadConfig(ci)).test.maxWorkers).toBeUndefined();
      }
    );

    it('never runs a vm pool without a memory limit for each worker', () => {
      const isVmPool = VM_POOLS.includes(config.test.pool);
      const hasMemoryLimit = Boolean(config.test.vmMemoryLimit);
      const isUnboundedVmPool = isVmPool && !hasMemoryLimit;

      expect(isUnboundedVmPool).toBe(false);
    });
  });
});
