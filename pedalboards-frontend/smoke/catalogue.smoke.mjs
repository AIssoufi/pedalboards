// Smoke test of the built frontend in a real browser, on a phone-sized viewport: the plugins page,
// a search, a system and the page of each fixture plugin show their plugins, without a sideways
// scroll or an error in the console, the count of the plugins reads on the line of the menu of the
// sorts on a wide screen, the official page of a plugin opens in a new tab, and the loader of a
// plugin page fills the width of its details and stays in place from the download of the details to
// the answer of the plugin

// Utils
import {
  expect, expectNoSidewaysScroll, FIXTURE_PLUGINS, test
} from './smoke-test.mjs';
import { isDetailsChunkUrl, isPluginApiUrl } from './utils.mjs';

/** Text searched by name, which only the abGate fixture plugin holds. */
const SEARCHED_TEXT = 'gate';

/** Plugin that the search finds. */
const FOUND_PLUGIN = FIXTURE_PLUGINS.find(({ label }) => label === 'abGate');

/** Fixture plugins that the search leaves out. */
const OTHER_PLUGINS = FIXTURE_PLUGINS.filter(plugin => plugin !== FOUND_PLUGIN);

/** System that the test picks among the filters, which some fixture plugins only are known to run on. */
const PICKED_SYSTEM = { id: 'windows', name: 'Windows' };

/** Fixture plugins known to run on that system, and the others. */
const SYSTEM_PLUGINS = FIXTURE_PLUGINS.filter(({ systems }) => Object.hasOwn(systems ?? {}, PICKED_SYSTEM.id));
const PLUGINS_WITHOUT_SYSTEM = FIXTURE_PLUGINS.filter(plugin => !SYSTEM_PLUGINS.includes(plugin));

/** Screen where the count of the plugins stands beside the menu of the sorts. */
const WIDE_VIEWPORT = { width: 1280, height: 800 };

/** The count of the plugins, and the label of the menu of the sorts beside it. */
const COUNT_SELECTOR = '.catalogue-count';
const SORT_LABEL_SELECTOR = '.catalogue-sort-label';

/** Widest gap between the baselines of two texts that read on the same line, in pixels. */
const MAX_BASELINE_GAP = 1;

/** Plugin whose page the test of the loader opens. */
const [WAITED_PLUGIN] = FIXTURE_PLUGINS;

/** Place of the details of a plugin while it loads, which holds the loader. */
const DETAILS_LOADING_SELECTOR = '.pedalboard-details-loading';

/** The loader in that place. */
const DETAILS_LOADER_SELECTOR = `${DETAILS_LOADING_SELECTOR} > .loader-container`;

/** Box of the error and the empty state of a plugin page, never of its loader. */
const DETAILS_STATE_SELECTOR = '.details-state';

/**
 * Holds the next request whose URL matches, until the test passes it on. Tried before the fixture
 * routes, which the page set first.
 *
 * @param {Object} params
 * @param {import('@playwright/test').Page} params.page - Page of the test.
 * @param {(url: URL) => boolean} params.matches - Tells whether a URL is the one to hold.
 * @returns {Promise<{ heldRoute: Promise<import('@playwright/test').Route> }>} Resolves once the
 *   route is set, with the held request, whose `fallback` passes it on to the fixture routes.
 */
const holdRequest = async ({ page, matches }) => {
  let holdRoute;
  const heldRoute = new Promise((resolve) => {
    holdRoute = resolve;
  });
  await page.route(matches, holdRoute, { times: 1 });
  // Wrapped, since an async function that returned the promise would wait for the request
  return { heldRoute };
};

/**
 * Measures the loader of a plugin page and its place, run in the browser. Self-contained, since
 * Playwright sends its source to the browser.
 *
 * @param {Object} params
 * @param {string} params.placeSelector - Selector of the place of the details while they load.
 * @param {string} params.loaderSelector - Selector of the loader in that place.
 * @returns {{ loaderWidth: number, placeWidth: number }} Their widths, in pixels.
 */
const measureLoaderWidths = ({ placeSelector, loaderSelector }) => ({
  loaderWidth: document.querySelector(loaderSelector).getBoundingClientRect().width,
  placeWidth: document.querySelector(placeSelector).getBoundingClientRect().width
});

/**
 * Measures the gap between the lines of two texts, run in the browser. Self-contained, since
 * Playwright sends its source to the browser.
 *
 * @param {Object} params
 * @param {string} params.textSelector - Selector of the first text.
 * @param {string} params.otherTextSelector - Selector of the other text.
 * @returns {number} The distance between the baselines of their last lines, in pixels.
 */
const measureBaselineGap = ({ textSelector, otherTextSelector }) => {
  const measureBaseline = (selector) => {
    // An empty inline block stands on the baseline of its line
    const marker = document.createElement('span');
    marker.style.display = 'inline-block';
    document.querySelector(selector).append(marker);
    const { bottom } = marker.getBoundingClientRect();
    marker.remove();

    return bottom;
  };

  return Math.abs(measureBaseline(textSelector) - measureBaseline(otherTextSelector));
};

/**
 * Finds the card of a plugin by its title, which its label gives.
 *
 * @param {Object} params
 * @param {import('@playwright/test').Page} params.page - Page of the test.
 * @param {string} params.label - Label of the plugin.
 * @returns {import('@playwright/test').Locator} The title of its card.
 */
const getCardTitle = ({ page, label }) => (
  page.getByRole('heading', { level: 2, name: label, exact: true })
);

test('the plugins page lists the plugins', async ({ page }) => {
  await page.goto('/plugins');

  for (const { label } of FIXTURE_PLUGINS) {
    await expect(getCardTitle({ page, label })).toBeVisible();
  }
  await expectNoSidewaysScroll(page);
});

test('the count of the plugins reads on the line of "Sort by" on a wide screen', async ({ page }) => {
  await page.setViewportSize(WIDE_VIEWPORT);
  await page.goto('/plugins');

  await expect(page.locator(COUNT_SELECTOR)).toContainText(String(FIXTURE_PLUGINS.length));
  // Both lines in one run of the page: a font that arrives between two calls would move the bar
  const baselineGap = await page.evaluate(measureBaselineGap, {
    textSelector: COUNT_SELECTOR,
    otherTextSelector: SORT_LABEL_SELECTOR
  });

  expect(baselineGap).toBeLessThanOrEqual(MAX_BASELINE_GAP);
});

test('the cards load a resized copy of each screenshot, never the full screenshot', async ({ page }) => {
  await page.goto('/plugins');

  for (const { label, screenshotCopies } of FIXTURE_PLUGINS) {
    const picture = page.getByRole('article').filter({ has: getCardTitle({ page, label }) }).locator('img');
    // The pictures below the first row load once they near the viewport
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toHaveJSProperty('complete', true);
    const loadedUrl = await picture.evaluate(image => image.currentSrc);

    expect(screenshotCopies.map(({ url }) => url), `copy loaded by the card of ${label}`).toContain(loadedUrl);
  }
});

test('a search lists the plugins found', async ({ page }) => {
  await page.goto('/plugins');
  await page.getByRole('searchbox', { name: 'Search plugins' }).fill(SEARCHED_TEXT);
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(new RegExp(`[?&]q=${SEARCHED_TEXT}`));
  await expect(getCardTitle({ page, label: FOUND_PLUGIN.label })).toBeVisible();
  for (const { label } of OTHER_PLUGINS) {
    await expect(getCardTitle({ page, label })).toHaveCount(0);
  }
  await expectNoSidewaysScroll(page);
});

test('a system picked in the sheet of the filters lists its plugins, reload included', async ({ page }) => {
  const expectPluginsOfSystem = async () => {
    for (const { label } of SYSTEM_PLUGINS) {
      await expect(getCardTitle({ page, label })).toBeVisible();
    }
    for (const { label } of PLUGINS_WITHOUT_SYSTEM) {
      await expect(getCardTitle({ page, label })).toHaveCount(0);
    }
  };

  await page.goto('/plugins');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Filters' });
  await sheet.getByRole('button', { name: PICKED_SYSTEM.name }).click();
  await expect(page).toHaveURL(new RegExp(`[?&]system=${PICKED_SYSTEM.id}$`));
  await sheet.getByRole('button', { name: /^Show \d+ results?$/ }).click();

  await expect(page.getByRole('button', { name: 'Filters (1 on)' })).toBeFocused();
  await expectPluginsOfSystem();
  await expectNoSidewaysScroll(page);

  await page.reload();
  await expectPluginsOfSystem();
});

for (const { _id, label } of FIXTURE_PLUGINS) {
  test(`the page of ${label} shows its details`, async ({ page }) => {
    await page.goto(`/plugin/${encodeURIComponent(_id)}`);

    await expect(page.getByRole('heading', { level: 1, name: label, exact: true })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
}

test('the official page of a plugin opens in a new tab', async ({ page, context }) => {
  const { _id, officialUrl } = FOUND_PLUGIN;
  // The routes of the page do not reach the tabs that it opens
  await context.route(url => url.origin === new URL(officialUrl).origin, route => route.fulfill({
    contentType: 'text/html', body: '<title>Official page</title>'
  }));
  const pluginPath = `/plugin/${encodeURIComponent(_id)}`;
  await page.goto(pluginPath);

  const [officialPage] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('link', { name: 'Official page' }).click()
  ]);

  await expect(officialPage).toHaveURL(officialUrl);
  await expect(page).toHaveURL(pluginPath);
});

test('the loader of a plugin page fills the width of its details', async ({ page }) => {
  // The plugin waits for the end of the measure
  const { heldRoute: heldPluginRequest } = await holdRequest({ page, matches: isPluginApiUrl });
  await page.goto(`/plugin/${encodeURIComponent(WAITED_PLUGIN._id)}`);

  const loader = page.locator(DETAILS_LOADER_SELECTOR);
  await expect(loader).toBeVisible();
  // Both widths in one run of the page: the loader of the details may replace the one of the
  // page between two calls, once the chunk of the details arrives
  const { loaderWidth, placeWidth } = await page.evaluate(measureLoaderWidths, {
    placeSelector: DETAILS_LOADING_SELECTOR,
    loaderSelector: DETAILS_LOADER_SELECTOR
  });
  expect(placeWidth).toBeGreaterThan(0);
  expect(loaderWidth).toBe(placeWidth);

  // The fixtures answer the plugin, which replaces the loader
  await (await heldPluginRequest).fallback();
  await expect(page.getByRole('heading', { level: 1, name: WAITED_PLUGIN.label, exact: true }))
    .toBeVisible();
  await expect(loader).toHaveCount(0);
});

test('the loader of a plugin page stays in place while its details download', async ({ page }) => {
  const { heldRoute: heldPluginRequest } = await holdRequest({ page, matches: isPluginApiUrl });
  const { heldRoute: heldChunkRequest } = await holdRequest({ page, matches: isDetailsChunkUrl });
  await page.goto(`/plugin/${encodeURIComponent(WAITED_PLUGIN._id)}`);

  // The loader of the page, while the chunk of the details downloads
  const chunkRoute = await heldChunkRequest;
  const loader = page.locator(DETAILS_LOADER_SELECTOR);
  await expect(loader).toBeVisible();
  await expect(page.locator(DETAILS_STATE_SELECTOR)).toHaveCount(0);
  const chunkLoader = await loader.elementHandle();
  const chunkLoaderBox = await chunkLoader.boundingBox();

  // The chunk arrives before the plugin: the loader of the details replaces the one of the page
  await chunkRoute.fallback();
  await expect.poll(() => chunkLoader.evaluate(element => element.isConnected)).toBe(false);
  await expect(loader).toBeVisible();
  expect(await loader.boundingBox()).toEqual(chunkLoaderBox);
  await expect(page.locator(DETAILS_STATE_SELECTOR)).toHaveCount(0);

  await (await heldPluginRequest).fallback();
  await expect(page.getByRole('heading', { level: 1, name: WAITED_PLUGIN.label, exact: true }))
    .toBeVisible();
  await expect(loader).toHaveCount(0);
});
