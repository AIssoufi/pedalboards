// Smoke test of the export and share dialogs of the builder: their status, empty until something
// is to be said, takes no room, then shows at its place, on a phone as on a computer

// Constants
import { BOARD_STORAGE_KEY } from './constants.mjs';

// Utils
import { expect, FIXTURE_PLUGINS, test } from './smoke-test.mjs';

/** Screens of the test, those of the mockups: a phone and a computer. */
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];

/** Room between two parts of a dialog, in CSS pixels. */
const DIALOG_GAP = 18;

/** Digits after the point that the measures compare, since a line of text may end between pixels. */
const MEASURE_DIGITS = 0;

/** Board of the browser, whose link and JSON the dialogs show. */
const BOARD = { name: 'Rig', pedals: [{ id: FIXTURE_PLUGINS[0]._id, isOn: true }] };

/**
 * Opens a dialog of the builder, once the board of the test is loaded.
 *
 * @param {Object} params
 * @param {import('@playwright/test').Page} params.page - Page of the test.
 * @param {{ width: number, height: number }} params.viewport - Size of the screen.
 * @param {string} params.buttonName - Name of the button that opens the dialog.
 * @returns {Promise<{
 *   dialog: import('@playwright/test').Locator, status: import('@playwright/test').Locator
 * }>} The dialog and its status, found by its role, so never hidden from a screen reader.
 */
const openDialog = async ({ page, viewport, buttonName }) => {
  await page.setViewportSize(viewport);
  await page.addInitScript(({ key, board }) => window.localStorage.setItem(key, JSON.stringify(board)), {
    key: BOARD_STORAGE_KEY, board: BOARD
  });
  await page.goto('/board');
  await page.getByRole('button', { name: buttonName, exact: true }).click();
  const dialog = page.getByRole('dialog');
  const status = dialog.getByRole('status');
  await expect(status).toHaveCount(1);
  await expect(status).toBeEmpty();

  return { dialog, status };
};

/**
 * Measures the room between the bottom of a part and the top of the next one.
 *
 * @param {Object} params
 * @param {import('@playwright/test').Locator} params.upper - Part above.
 * @param {import('@playwright/test').Locator} params.lower - Part below.
 * @returns {Promise<number>} The room, in CSS pixels.
 */
const measureGap = async ({ upper, lower }) => {
  const upperBox = await upper.boundingBox();
  const lowerBox = await lower.boundingBox();

  return lowerBox.y - (upperBox.y + upperBox.height);
};

/**
 * Measures the room that a dialog leaves under its last part, less the one it leaves on the left
 * of that part: its margins are the same on every side, so any other number is an empty space.
 *
 * @param {Object} params
 * @param {import('@playwright/test').Locator} params.dialog - Dialog.
 * @param {import('@playwright/test').Locator} params.lastPart - Its last visible part.
 * @returns {Promise<number>} The room left over, in CSS pixels.
 */
const measureRoomLeftUnder = async ({ dialog, lastPart }) => {
  const dialogBox = await dialog.boundingBox();
  const partBox = await lastPart.boundingBox();
  const margin = partBox.x - dialogBox.x;

  return dialogBox.y + dialogBox.height - (partBox.y + partBox.height) - margin;
};

VIEWPORTS.forEach((viewport) => {
  test(`the export dialog leaves no room for an empty status at ${viewport.width}px`, async ({ page }) => {
    const { dialog, status } = await openDialog({ page, viewport, buttonName: 'Export JSON' });
    const code = dialog.getByRole('region', { name: 'JSON of the pedalboard' });
    const cancel = dialog.getByRole('button', { name: 'Cancel' });

    expect(await measureGap({ upper: code, lower: cancel })).toBeCloseTo(DIALOG_GAP, MEASURE_DIGITS);

    // A browser that cannot build the file
    await page.evaluate(() => {
      URL.createObjectURL = () => {
        throw new Error('No file');
      };
    });
    await dialog.getByRole('button', { name: 'Download .json' }).click();

    await expect(status).toHaveText('Could not download the file: copy the JSON above instead.');
    expect(await measureGap({ upper: code, lower: status })).toBeCloseTo(DIALOG_GAP, MEASURE_DIGITS);
    expect(await measureGap({ upper: status, lower: cancel })).toBeCloseTo(DIALOG_GAP, MEASURE_DIGITS);
  });

  test(`the share dialog leaves no room for an empty status at ${viewport.width}px`, async ({ page }) => {
    const { dialog, status } = await openDialog({ page, viewport, buttonName: 'Share' });
    const link = dialog.getByRole('textbox', { name: 'Link' });

    expect(await measureRoomLeftUnder({ dialog, lastPart: link })).toBeCloseTo(0, MEASURE_DIGITS);

    await dialog.getByRole('button', { name: 'Copy' }).click();

    // Copied or refused, as the browser of the test decides: both outcomes have a text
    await expect(status).not.toBeEmpty();
    expect(await measureGap({ upper: link, lower: status })).toBeCloseTo(DIALOG_GAP, MEASURE_DIGITS);
    expect(await measureRoomLeftUnder({ dialog, lastPart: status })).toBeCloseTo(0, MEASURE_DIGITS);
  });
});
