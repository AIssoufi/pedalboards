// The `test` of the smoke test: its page gets the headers of `_headers`, answers the API from the
// fixture plugins, draws the pictures of their pedals, refuses every other site, and fails the
// test on a console error, such as a violation of the Content Security Policy

// Dependencies
import { readFile } from 'node:fs/promises';
import { expect, test as base } from '@playwright/test';

// Fixtures
import FIXTURE_PLUGINS from './fixtures/plugins.json' with { type: 'json' };

// Utils
import { parseHeadersRules } from '../scripts/utils.mjs';
import { answerApiRequest } from './fixture-api.mjs';
import { drawPicture, listPictureUrls } from './fixture-picture.mjs';
import {
  describeConsoleMessage, findPathHeaders, isApiUrl, measureSidewaysScroll
} from './utils.mjs';

// Constants
import { BUILD_HEADERS_URL } from '../scripts/constants.mjs';
import {
  API_HEADERS,
  MAX_OVERFLOWING_ELEMENTS,
  OUTSIDE_REQUEST_ERROR,
  PAGE_RESOURCE_TYPE,
  PICTURE_CONTENT_TYPE
} from './constants.mjs';

/**
 * URLs of the pictures of the fixture plugins: their screenshots, the copies of their screenshots
 * and their thumbnails.
 */
const PICTURE_URLS = new Set(listPictureUrls(FIXTURE_PLUGINS));

/**
 * Rules of the headers file of the build, which Vite copies from `public/_headers` and Cloudflare
 * Pages applies to the live site.
 */
const HEADERS_RULES = parseHeadersRules(await readFile(BUILD_HEADERS_URL, 'utf8'));

/**
 * Answers a page of the site from the preview server, which sends none of the headers of
 * `_headers`, with the headers that Cloudflare Pages adds to it, so that the browser refuses what
 * the Content Security Policy of the live site refuses. Leaves every other file of the site to the
 * preview server: the policy of a page rules what the page loads.
 *
 * @param {import('@playwright/test').Route} route - Request held by Playwright.
 * @returns {Promise<void>} Resolves once the answer is sent, or the request passed on.
 */
const answerWithSiteHeaders = async (route) => {
  const request = route.request();
  const isPage = request.resourceType() === PAGE_RESOURCE_TYPE;

  if (!isPage) {
    return route.fallback();
  }

  const response = await route.fetch();
  const { pathname } = new URL(request.url());

  return route.fulfill({
    response,
    headers: { ...response.headers(), ...findPathHeaders({ rules: HEADERS_RULES, pathname }) }
  });
};

/**
 * Answers a request of the API from the fixture plugins.
 *
 * @param {import('@playwright/test').Route} route - Request held by Playwright.
 * @returns {Promise<void>} Resolves once the answer is sent.
 */
const answerFromFixtures = (route) => {
  const { status, body } = answerApiRequest({ url: route.request().url(), plugins: FIXTURE_PLUGINS });

  return route.fulfill({ status, headers: API_HEADERS, json: body });
};

/**
 * Answers the picture of a fixture plugin with a rectangle of its size.
 *
 * @param {import('@playwright/test').Route} route - Request held by Playwright.
 * @returns {Promise<void>} Resolves once the answer is sent.
 */
const answerPicture = route => route.fulfill({
  contentType: PICTURE_CONTENT_TYPE,
  body: drawPicture({ url: route.request().url(), plugins: FIXTURE_PLUGINS })
});

/**
 * The `test` of Playwright, whose page gets the headers of `_headers`, answers the API and the
 * pictures from the fixtures, refuses every other site, and fails the test on an error in the
 * console, an uncaught exception or a request to another site. A violation of the Content
 * Security Policy is an error of the console. WebKit logs nothing when a request is refused, so
 * the refusal itself counts as an error.
 */
const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const siteOrigin = new URL(baseURL).origin;
    const errors = [];

    // Playwright tries the last route first, so this one only takes what the others leave
    await page.route(url => url.origin !== siteOrigin, (route) => {
      errors.push(`${OUTSIDE_REQUEST_ERROR}: ${route.request().url()}`);
      return route.abort();
    });
    // The pages of the site, which no route below answers
    await page.route(url => url.origin === siteOrigin, answerWithSiteHeaders);
    await page.route(isApiUrl, answerFromFixtures);
    // After the API, so tried before it: the copies of the screenshots sit under /api/screenshots
    await page.route(url => PICTURE_URLS.has(url.href), answerPicture);
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(describeConsoleMessage(message));
    });
    page.on('pageerror', error => errors.push(error.message));

    await use(page);

    expect(errors, 'errors of the page').toEqual([]);
  }
});

/**
 * Checks that the page does not scroll sideways, once the network is idle, so that the late
 * pictures are laid out. The message names the first elements that stick out.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {Promise<void>} Resolves when the check passes.
 */
const expectNoSidewaysScroll = async (page) => {
  await page.waitForLoadState('networkidle');
  const { overflow, overflowingElements } = await page.evaluate(
    measureSidewaysScroll,
    MAX_OVERFLOWING_ELEMENTS
  );

  expect(overflow, `sideways scroll, from ${overflowingElements.join(', ')}`).toBe(0);
};

export {
  expect,
  expectNoSidewaysScroll,
  FIXTURE_PLUGINS,
  HEADERS_RULES,
  test
};
