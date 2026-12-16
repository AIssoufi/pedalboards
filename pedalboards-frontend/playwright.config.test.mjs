// Playwright itself needs globals of Node.js that jsdom lacks, such as TransformStream: its config
// helper returns the configuration as it is, and its devices only matter by their browser
vi.mock('@playwright/test', () => ({
  defineConfig: config => config,
  devices: {
    'Desktop Chrome': { browserName: 'chromium' },
    'Desktop Safari': { browserName: 'webkit' }
  }
}));

// The values of the CI variable outside the CI: unset, or set empty
const LOCAL_SETTINGS = [
  { setting: 'unset', ci: undefined },
  { setting: 'empty', ci: '' }
];
// The values of the CI variable that the CI sets, GitHub Actions `true`
const CI_SETTINGS = [
  { setting: 'true', ci: 'true' },
  { setting: '1', ci: '1' }
];
// Width of a phone, at which the smoke test opens the pages in every browser
const PHONE_WIDTH = 390;

/**
 * Loads the configuration again, with the CI variable given, since it reads it once on import.
 *
 * @param {string | undefined} ci - Value of the CI variable, undefined to unset it.
 * @returns {Promise<import('@playwright/test').PlaywrightTestConfig>} The configuration.
 */
const loadConfig = async ci => {
  vi.stubEnv('CI', ci);
  vi.resetModules();
  const { default: config } = await import('./playwright.config.mjs');

  return config;
};

/**
 * Lists the browsers of a configuration.
 *
 * @param {import('@playwright/test').PlaywrightTestConfig} config - The configuration.
 * @returns {string[]} The names of its projects.
 */
const readBrowsers = config => config.projects.map(({ name }) => name);

describe('playwright.config.mjs', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe.each(LOCAL_SETTINGS)('outside the CI, CI $setting', ({ ci }) => {
    it('runs one test at a time', async () => {
      expect((await loadConfig(ci)).workers).toBe(1);
    });

    it('runs Chromium alone', async () => {
      expect(readBrowsers(await loadConfig(ci))).toEqual(['chromium']);
    });
  });

  describe.each(CI_SETTINGS)('in the CI, CI $setting', ({ ci }) => {
    it('keeps the number of workers of Playwright', async () => {
      expect((await loadConfig(ci)).workers).toBeUndefined();
    });

    it('runs Chromium and WebKit', async () => {
      expect(readBrowsers(await loadConfig(ci))).toEqual(['chromium', 'webkit']);
    });
  });

  it.each([...LOCAL_SETTINGS, ...CI_SETTINGS])(
    'runs each project in its own browser, CI $setting',
    async ({ ci }) => {
      const projects = (await loadConfig(ci)).projects;

      expect(projects.every(({ name, use }) => use.browserName === name)).toBe(true);
    }
  );

  it.each([...LOCAL_SETTINGS, ...CI_SETTINGS])(
    'opens the pages at the width of a phone in each browser, CI $setting',
    async ({ ci }) => {
      const widths = (await loadConfig(ci)).projects.map(({ use }) => use.viewport.width);

      expect(widths.every(width => width === PHONE_WIDTH)).toBe(true);
    }
  );
});
