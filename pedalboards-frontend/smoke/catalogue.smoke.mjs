// Smoke test of the built frontend in a real browser, on a phone-sized viewport: the plugins page,
// a search and the page of each fixture plugin show their plugins, without a sideways scroll or
// an error in the console

// Utils
import {
  expect, expectNoSidewaysScroll, FIXTURE_PLUGINS, test
} from './smoke-test.mjs';

/** Text searched by name, which only the abGate fixture plugin holds. */
const SEARCHED_TEXT = 'gate';

/** Plugin that the search finds. */
const FOUND_PLUGIN = FIXTURE_PLUGINS.find(({ label }) => label === 'abGate');

/** Fixture plugins that the search leaves out. */
const OTHER_PLUGINS = FIXTURE_PLUGINS.filter(plugin => plugin !== FOUND_PLUGIN);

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

for (const { _id, label } of FIXTURE_PLUGINS) {
  test(`the page of ${label} shows its details`, async ({ page }) => {
    await page.goto(`/plugin/${encodeURIComponent(_id)}`);

    await expect(page.getByRole('heading', { level: 1, name: label, exact: true })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
}
