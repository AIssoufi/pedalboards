// Smoke test of the two journeys that lead a visitor to the plugins to install, on the screen of a
// computer: a system picked beside the catalogue leaves only the plugins known to run on it, and
// the shared link of a chain of four pedals names the four plugins, each with its official page

// Utils
import { expect, FIXTURE_PLUGINS, test } from './smoke-test.mjs';

/** Screen of a computer, where the filters stay beside the catalogue. */
const COMPUTER_VIEWPORT = { width: 1440, height: 900 };

/** Systems that the catalogue offers, under their id in the address of the page. */
const SYSTEMS = [
  { id: 'linux', name: 'Linux' },
  { id: 'windows', name: 'Windows' },
  { id: 'macos', name: 'macOS' }
];

/** Number of pedals of the shared chain. */
const CHAIN_LENGTH = 4;

/** Plugins of the shared chain, and the link that shares it. */
const CHAIN_PLUGINS = FIXTURE_PLUGINS.slice(0, CHAIN_LENGTH);
const SHARED_BOARD_PATH = `/board?name=Rig&chain=${CHAIN_PLUGINS.map(({ _id }) => _id).join(',')}`;

/**
 * Lists the labels of plugins, which their cards and their lines to install show.
 *
 * @param {typeof FIXTURE_PLUGINS} plugins - Fixture plugins.
 * @returns {Array<string>} Their labels, in the same order.
 */
const listLabels = plugins => plugins.map(({ label }) => label);

test.use({ viewport: COMPUTER_VIEWPORT });

for (const { id, name } of SYSTEMS) {
  test(`${name}, picked beside the catalogue, lists only its plugins`, async ({ page }) => {
    const systemPlugins = FIXTURE_PLUGINS.filter(({ systems }) => Object.hasOwn(systems ?? {}, id));
    // With every fixture plugin on the system, the test would pass without the filter
    expect(systemPlugins.length).toBeGreaterThan(0);
    expect(systemPlugins.length).toBeLessThan(FIXTURE_PLUGINS.length);
    const cardTitles = page.getByRole('article').getByRole('heading', { level: 2 });
    await page.goto('/plugins');
    await expect(cardTitles).toHaveText(listLabels(FIXTURE_PLUGINS));

    await page.getByRole('complementary', { name: 'Filters' })
      .getByRole('button', { name, exact: true })
      .click();

    await expect(page).toHaveURL(new RegExp(`[?&]system=${id}$`));
    await expect(cardTitles).toHaveText(listLabels(systemPlugins));
  });
}

test('the shared link of four pedals names the plugins to install, with their official pages', async ({ page }) => {
  expect(CHAIN_PLUGINS).toHaveLength(CHAIN_LENGTH);
  await page.goto(SHARED_BOARD_PATH);

  const list = page.getByRole('region', { name: 'What to install' });
  await expect(list.locator('.install-line-name')).toHaveText(listLabels(CHAIN_PLUGINS));
  for (const { label, officialUrl } of CHAIN_PLUGINS) {
    await expect(list.getByRole('link', { name: `Official page of ${label}` }))
      .toHaveAttribute('href', officialUrl);
  }
});
