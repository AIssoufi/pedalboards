// Smoke test of the panels of the builder: where the rack and the selected pedal do not fit side
// by side, the selected pedal stands before the rack, on screen as in the reading order, and on
// its right anywhere else, up to the two widths around the limit. The selected pedal and the
// filter of the rack stay when the screen turns, and a phone does not zoom into the filter

// Utils
import { expect, FIXTURE_PLUGINS, test } from './smoke-test.mjs';

/** Height of the screens of the test. */
const SCREEN_HEIGHT = 844;

/** Widths where the panels are stacked: a phone, and the last width under the limit. */
const STACKED_WIDTHS = [390, 947];

/** Widths where the panels fit side by side: the first one, and a computer. */
const SIDE_BY_SIDE_WIDTHS = [948, 1440];

/** Screen of a tablet, upright then turned. */
const UPRIGHT_TABLET = { width: 820, height: 1180 };
const TURNED_TABLET = { width: 1180, height: 820 };

/** Widest phone, whose browser zooms into a field with a text under 16 pixels. */
const WIDEST_PHONE_WIDTH = 599;
const FIELD_FONT_SIZE = '16px';

/** Names of the panels, which their headings show. */
const PANEL_NAME_PATTERN = /^(Add from the rack|Selected pedal|What to install)$/;

/** Key of the board in the storage of the browser. */
const BOARD_STORAGE_KEY = 'pb-board';

/** Board of the browser, whose second pedal the test selects. */
const [FIRST_PLUGIN, SECOND_PLUGIN] = FIXTURE_PLUGINS;
const BOARD = {
  name: 'Rig', pedals: [FIRST_PLUGIN, SECOND_PLUGIN].map(({ _id }) => ({ id: _id, isOn: true }))
};

/**
 * Finds the parts of the builder that the test reads.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {Record<string, import('@playwright/test').Locator>} The panels, the filter of the rack
 *   and the link of the selected pedal to its controls.
 */
const findParts = (page) => {
  const rack = page.getByRole('region', { name: 'Add from the rack' });
  const selectedPedal = page.getByRole('complementary', { name: 'Selected pedal' });

  return {
    rack,
    selectedPedal,
    installList: page.getByRole('region', { name: 'What to install' }),
    filter: rack.getByRole('searchbox', { name: 'Filter the rack' }),
    controlsLink: selectedPedal.getByRole('link', { name: 'Open controls' })
  };
};

/**
 * Opens the builder on a screen, with the board of the test and its rack loaded, and selects the
 * second pedal.
 *
 * @param {Object} params
 * @param {import('@playwright/test').Page} params.page - Page of the test.
 * @param {{ width: number, height: number }} params.viewport - Size of the screen.
 * @returns {Promise<ReturnType<typeof findParts>>} The parts of the builder.
 */
const openBuilder = async ({ page, viewport }) => {
  await page.setViewportSize(viewport);
  await page.addInitScript(({ key, board }) => window.localStorage.setItem(key, JSON.stringify(board)), {
    key: BOARD_STORAGE_KEY, board: BOARD
  });
  await page.goto('/board');
  const parts = findParts(page);
  await expect(parts.rack.getByRole('listitem')).toHaveCount(FIXTURE_PLUGINS.length);
  await page.getByRole('button', { name: SECOND_PLUGIN.label, exact: true }).click();
  await expect(parts.controlsLink).toBeVisible();
  await expect(parts.installList).toBeVisible();

  return parts;
};

/**
 * Finds the names of the panels, in the order of the page, which the keyboard and the screen
 * readers follow.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {import('@playwright/test').Locator} The headings of the panels.
 */
const findPanelHeadings = page => page.getByRole('heading', { level: 2, name: PANEL_NAME_PATTERN });

/**
 * Checks that the panels are stacked, the selected pedal first, on screen and in the page.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {Promise<void>} Resolves when the check passes.
 */
const expectStacked = async (page) => {
  await expect(findPanelHeadings(page)).toHaveText(['Selected pedal', 'Add from the rack', 'What to install']);
  const { rack, selectedPedal, installList } = findParts(page);
  const [rackBox, selectedBox, installBox] = await Promise.all(
    [rack, selectedPedal, installList].map(panel => panel.boundingBox())
  );

  expect(selectedBox.y + selectedBox.height, 'end of the selected pedal').toBeLessThanOrEqual(rackBox.y);
  expect(rackBox.y + rackBox.height, 'end of the rack').toBeLessThanOrEqual(installBox.y);
  expect(selectedBox.width, 'width of the selected pedal').toBeCloseTo(rackBox.width, 0);
};

/**
 * Checks that the selected pedal and what to install stand on the right of the rack, and that the
 * page reads them after it.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {Promise<void>} Resolves when the check passes.
 */
const expectSideBySide = async (page) => {
  await expect(findPanelHeadings(page)).toHaveText(['Add from the rack', 'Selected pedal', 'What to install']);
  const { rack, selectedPedal, installList } = findParts(page);
  const [rackBox, selectedBox, installBox] = await Promise.all(
    [rack, selectedPedal, installList].map(panel => panel.boundingBox())
  );

  expect(selectedBox.x, 'left of the selected pedal').toBeGreaterThanOrEqual(rackBox.x + rackBox.width);
  expect(selectedBox.y, 'top of the selected pedal').toBeCloseTo(rackBox.y, 0);
  expect(installBox.x, 'left of what to install').toBeCloseTo(selectedBox.x, 0);
  expect(installBox.y, 'top of what to install').toBeGreaterThanOrEqual(selectedBox.y + selectedBox.height);
};

for (const width of STACKED_WIDTHS) {
  test(`the selected pedal comes before the rack at ${width} px`, async ({ page }) => {
    const { filter, controlsLink } = await openBuilder({ page, viewport: { width, height: SCREEN_HEIGHT } });

    await expectStacked(page);
    await controlsLink.focus();
    await page.keyboard.press('Tab');
    await expect(filter).toBeFocused();
  });
}

for (const width of SIDE_BY_SIDE_WIDTHS) {
  test(`the selected pedal stands on the right of the rack at ${width} px`, async ({ page }) => {
    await openBuilder({ page, viewport: { width, height: SCREEN_HEIGHT } });

    await expectSideBySide(page);
  });
}

test('turning a tablet keeps the selected pedal and the filter of the rack', async ({ page }) => {
  const { selectedPedal, filter } = await openBuilder({ page, viewport: UPRIGHT_TABLET });
  await filter.fill(FIRST_PLUGIN.label);

  const expectKept = async () => {
    await expect(selectedPedal).toContainText(SECOND_PLUGIN.label);
    await expect(filter).toHaveValue(FIRST_PLUGIN.label);
    await expect(filter).toBeFocused();
  };

  await page.setViewportSize(TURNED_TABLET);
  await expectSideBySide(page);
  await expectKept();

  await page.setViewportSize(UPRIGHT_TABLET);
  await expectStacked(page);
  await expectKept();
});

test('a phone does not zoom into the filter of the rack', async ({ page }) => {
  const { filter } = await openBuilder({
    page, viewport: { width: WIDEST_PHONE_WIDTH, height: SCREEN_HEIGHT }
  });

  await expect(filter).toHaveCSS('font-size', FIELD_FONT_SIZE);
});
