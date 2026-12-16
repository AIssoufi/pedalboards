// Dependencies
import { readFileSync } from 'node:fs';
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

// The plugin that serves files of the site at the same addresses in the admin
const SHARED_FILES_PLUGIN = config.plugins.flat().find(({ name }) => name === 'shared-site-files');
const SITE_PUBLIC_PATH = '../pedalboards-frontend/public/';
const PAGE_PATH = './index.html';
// The icons of the site that the admin shares: the tab icon, as a vector and at 16, 32 and 48 px,
// and the home screen icon of iOS, with the type that the development server gives each
const SHARED_ICONS = [
  { fileName: 'favicon.svg', contentType: 'image/svg+xml' },
  { fileName: 'favicon.ico', contentType: 'image/x-icon' },
  { fileName: 'apple-touch-icon.png', contentType: 'image/png' }
];
// Icons of the site that the admin does not use: its install icons, without a manifest to list them
const UNSHARED_ICON_PATHS = ['/icon-192.png', '/icon-512.png', '/icon-maskable-512.png'];
// A tab or home screen icon that the page links, and the path it links, without its leading slash
const ICON_LINK_PATTERN = /<link rel="(?:icon|apple-touch-icon)" href="\/([^"]+)"/g;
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

// A path rather than a URL, which jsdom would resolve against the address of its page
const readProjectFile = relativePath => readFileSync(join(import.meta.dirname, relativePath));

const readSiteFile = fileName => readProjectFile(`${SITE_PUBLIC_PATH}${fileName}`);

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
 * Runs the build step of the plugin.
 *
 * @returns {Array<{ type: string, fileName: string, source: Buffer }>} The files that it writes
 *   into the build.
 */
const emitBuildFiles = () => {
  const files = [];

  SHARED_FILES_PLUGIN.generateBundle.call({ emitFile: file => files.push(file) });
  return files;
};

/**
 * Starts the plugin on a stand-in for the development server, then requests one address of it.
 *
 * @param {string} path - Address of the request, such as `/favicon.svg`.
 * @returns {{ contentType: string | null, body: Buffer | null }} The type and the bytes of the
 *   answer, both null when the plugin does not serve the address.
 */
const requestDevServer = path => {
  const handlers = new Map();
  const answer = { contentType: null, body: null };
  const response = {
    setHeader: (_name, value) => { answer.contentType = value; },
    end: body => { answer.body = body; }
  };

  SHARED_FILES_PLUGIN.configureServer({
    middlewares: { use: (route, handler) => handlers.set(route, handler) }
  });
  handlers.get(path)?.({}, response);
  return answer;
};

/**
 * Lists the icons that the page of the admin links.
 *
 * @returns {string[]} Their file names, such as `favicon.svg`.
 */
const readLinkedIcons = () => Array.from(
  readProjectFile(PAGE_PATH).toString().matchAll(ICON_LINK_PATTERN),
  ([, fileName]) => fileName
);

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

  describe('icons of the site', () => {
    it.each(SHARED_ICONS)('writes $fileName of the site into the build', ({ fileName }) => {
      const file = emitBuildFiles().find(emitted => emitted.fileName === fileName);

      expect(file.type).toBe('asset');
      expect(file.source.equals(readSiteFile(fileName))).toBe(true);
    });

    it.each(SHARED_ICONS)(
      'serves $fileName of the site as $contentType on the development server',
      ({ fileName, contentType }) => {
        const answer = requestDevServer(`/${fileName}`);

        expect(answer.contentType).toBe(contentType);
        expect(answer.body.equals(readSiteFile(fileName))).toBe(true);
      }
    );

    it.each(UNSHARED_ICON_PATHS)('serves no %s, an install icon of the site only', path => {
      expect(requestDevServer(path)).toEqual({ contentType: null, body: null });
      expect(emitBuildFiles().map(({ fileName }) => `/${fileName}`)).not.toContain(path);
    });

    it('writes into the build every icon that the page links', () => {
      const linkedIcons = readLinkedIcons();
      const emittedNames = emitBuildFiles().map(({ fileName }) => fileName);

      expect(linkedIcons).toEqual(SHARED_ICONS.map(({ fileName }) => fileName));
      expect(emittedNames).toEqual(expect.arrayContaining(linkedIcons));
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
