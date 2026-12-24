// Smoke test of the small texts and of the filter chips, which only a real browser draws: in both
// themes, the texts reach the minimum contrast on the backgrounds under them, under the mouse and
// with the focus too, and each chip takes the touches just above and below its drawing, without
// taking those of the next line

// Utils
import { measureContrast, readTextColors } from './contrast.mjs';
import { expect, FIXTURE_PLUGINS, test } from './smoke-test.mjs';

// Constants
import { MIN_TEXT_CONTRAST, SESSION_PATHNAME } from './constants.mjs';

/** Themes of the site, and the key of the browser storage that keeps the one picked. */
const THEMES = ['dark', 'light'];
const THEME_STORAGE_KEY = 'pb-theme';

/** Screen of a computer, where the filters stay beside the catalogue. */
const COMPUTER_VIEWPORT = { width: 1440, height: 900 };

/** Selectors of the texts measured. */
const SELECTORS = Object.freeze({
  searchPrefix: '.select-menu-prefix',
  optionHint: '.select-menu-option-hint',
  chainCaption: '.signal-chain-caption',
  chainPlug: '.signal-chain-plug'
});

/**
 * Where the amber text is drawn: the backgrounds under it, from the one of the page to the nearest,
 * each a token of `src/styles/tokens.css`.
 */
const ACCENT_TEXT_BACKGROUNDS = [
  ['--pb-bg'],
  ['--pb-bg', '--pb-accent-tint'],
  ['--pb-surface'],
  ['--pb-surface', '--pb-accent-tint'],
  ['--pb-board']
];

/** Page of a plugin, whose button adds it to the pedalboard. */
const PLUGIN_PATH = `/plugin/${FIXTURE_PLUGINS[0]._id}`;

/** Link that shares a chain of one pedal. */
const SHARED_BOARD_PATH = `/board?name=Rig&chain=${FIXTURE_PLUGINS[0]._id}`;

/** Member signed in, and their only pedalboard. */
const MEMBER = {
  id: 'member', name: 'Sam', email: 'sam@example.com', role: 'member'
};
const MEMBER_BOARD = {
  id: 'rig',
  name: 'Rig',
  pedals: [{ id: FIXTURE_PLUGINS[0]._id, isOn: true }],
  description: '',
  isPublic: false,
  isHidden: false,
  hiddenReason: '',
  slug: 'rig',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z'
};

/** Answers of the API to that member, by route. */
const MEMBER_ANSWERS = Object.freeze({
  [SESSION_PATHNAME]: { user: MEMBER, session: { id: 'session', userId: MEMBER.id } },
  '/api/me/favourites': { data: [] },
  '/api/me/boards': { data: [MEMBER_BOARD] }
});

/** Height of a chip as it is drawn, and how far its touch area goes above and below, in pixels. */
const CHIP_HEIGHT = 36;
const TOUCH_OVERFLOW = 4;

/** Rows of pixels probed above and below a chip, more than its touch area takes. */
const PROBED_ROWS = 12;

/**
 * How far an edge of the touch area may be from its place, always less than this, in pixels: the
 * browsers round the edges of a chip laid out between two pixels.
 */
const EDGE_TOLERANCE = 1;

/**
 * Opens the pages of a test in a theme.
 *
 * @param {Object} params
 * @param {import('@playwright/test').Page} params.page - Page of the test.
 * @param {string} params.theme - One of THEMES.
 * @returns {Promise<void>} Resolves once the next pages open in the theme.
 */
const pickTheme = ({ page, theme }) => page.addInitScript(
  ({ key, value }) => window.localStorage.setItem(key, value),
  { key: THEME_STORAGE_KEY, value: theme }
);

/**
 * Answers the API as it answers a signed-in member. Tried before the fixture routes, which the
 * page set first.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {Promise<void>} Resolves once the routes are set.
 */
const signIn = page => page.route(
  url => Object.hasOwn(MEMBER_ANSWERS, url.pathname),
  route => route.fulfill({ json: MEMBER_ANSWERS[new URL(route.request().url()).pathname] })
);

/**
 * Checks that a text reaches the minimum contrast.
 *
 * @param {Object} params
 * @param {import('@playwright/test').Locator} params.text - Element that holds the text.
 * @param {string} params.name - Name of the text, for the report of a failure.
 * @returns {Promise<void>} Resolves when the check passes.
 */
const expectReadable = async ({ text, name }) => {
  await expect(text).toBeVisible();
  const colors = await text.evaluate(readTextColors);

  expect(measureContrast(colors), `contrast of ${name}`).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
};

/**
 * Adds a text in the amber of the texts to the page, over the given backgrounds, run in the browser.
 * Self-contained, since Playwright sends its source to the browser.
 *
 * @param {Object} params
 * @param {string[]} params.backgrounds - Tokens of the backgrounds, the farthest first.
 * @param {string} params.testId - Test id of the element that holds the text.
 * @returns {void}
 */
const addAccentText = ({ backgrounds, testId }) => {
  const holder = backgrounds.reduce((parent, token) => {
    const layer = document.createElement('div');
    layer.style.backgroundColor = `var(${token})`;

    return parent.appendChild(layer);
  }, document.body);
  holder.style.color = 'var(--pb-accent-text)';
  holder.dataset.testid = testId;
  holder.textContent = 'Amber text';
};

/**
 * Measures a chip and how far around its drawing a touch reaches it, run in the browser.
 * Self-contained, since Playwright sends its source to the browser.
 *
 * @param {Element} chip - The chip.
 * @param {number} probedRows - Rows of pixels to probe above and below its drawing.
 * @returns {{ height: number, above: number, below: number }} The height of its drawing, and the
 *   reach of a touch above and below it, in pixels.
 */
const measureTouchArea = (chip, probedRows) => {
  chip.scrollIntoView({ block: 'center' });
  const { left, top, bottom, width, height } = chip.getBoundingClientRect();
  // Whole pixels: between two of them, `elementFromPoint` may answer for either
  const middle = Math.round(left + width / 2);
  const firstRow = Math.round(top) - probedRows;
  const rows = Array.from({ length: Math.round(height) + 2 * probedRows }, (_, index) => firstRow + index);
  const touchedRows = rows.filter(y => document.elementFromPoint(middle, y) === chip);

  return { height, above: top - touchedRows.at(0), below: touchedRows.at(-1) + 1 - bottom };
};

/**
 * Checks the drawing and the touch area of each category chip. The chips take several lines, so an
 * area that went over the next line would take the touches of its chips.
 *
 * @param {import('@playwright/test').Locator} group - Group of the chips.
 * @returns {Promise<void>} Resolves when the check passes.
 */
const expectTouchAreas = async (group) => {
  const chips = group.getByRole('button');
  await expect(chips.nth(1)).toBeVisible();
  const tops = await chips.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
  expect(new Set(tops).size, 'lines of chips').toBeGreaterThan(1);

  for (const chip of await chips.all()) {
    const name = await chip.textContent();
    const { height, above, below } = await chip.evaluate(measureTouchArea, PROBED_ROWS);

    expect(height, `height of ${name}`).toBe(CHIP_HEIGHT);
    // Two chips that shared a row would leave one of them short of its reach
    expect(Math.abs(above - TOUCH_OVERFLOW), `reach above ${name}, ${above}px`).toBeLessThan(EDGE_TOLERANCE);
    expect(Math.abs(below - TOUCH_OVERFLOW), `reach below ${name}, ${below}px`).toBeLessThan(EDGE_TOLERANCE);
  }
};

for (const theme of THEMES) {
  test.describe(`in the ${theme} theme`, () => {
    test.use({ viewport: COMPUTER_VIEWPORT });

    test.beforeEach(({ page }) => pickTheme({ page, theme }));

    test('the word before the field of the search is readable', async ({ page }) => {
      await page.goto('/plugins');

      await expectReadable({ text: page.locator(SELECTORS.searchPrefix), name: 'the word before the field' });
    });

    test('the hints of the sorts are readable, chosen, focused and under the mouse', async ({ page }) => {
      await page.goto('/plugins');
      await page.getByRole('button', { name: /^Sort by/ }).press('Enter');
      const options = page.getByRole('listbox').getByRole('option');
      const chosenOption = options.and(page.locator('[aria-selected="true"]'));
      const [, focusedOption, hoveredOption] = await options.all();

      await expectReadable({ text: chosenOption.locator(SELECTORS.optionHint), name: 'the chosen hint' });
      await page.keyboard.press('ArrowDown');
      await expect(focusedOption).toBeFocused();
      await expectReadable({ text: focusedOption.locator(SELECTORS.optionHint), name: 'the focused hint' });
      await hoveredOption.hover();
      await expectReadable({ text: hoveredOption.locator(SELECTORS.optionHint), name: 'the hint under the mouse' });
    });

    test('the captions of both ends of a chain are readable', async ({ page }) => {
      await page.goto(SHARED_BOARD_PATH);
      const captions = page.locator(SELECTORS.chainCaption);
      await expect(captions).toHaveText(['Guitar', 'Amp']);

      for (const caption of await captions.all()) {
        await expectReadable({ text: caption, name: await caption.textContent() });
      }
    });

    test('the IN and OUT of both ends of a chain are readable', async ({ page }) => {
      await page.goto(SHARED_BOARD_PATH);
      const plugs = page.locator(SELECTORS.chainPlug);
      await expect(plugs).toHaveText(['IN', 'OUT']);

      for (const plug of await plugs.all()) {
        await expectReadable({ text: plug, name: await plug.textContent() });
      }
    });

    test('the button of a plugin on the board is readable', async ({ page }) => {
      await page.goto(PLUGIN_PATH);
      await page.getByRole('button', { name: 'Add to my pedalboard' }).click();

      await expectReadable({
        text: page.getByRole('button', { name: 'On your board', pressed: true }),
        name: 'the pressed button'
      });
    });

    for (const backgrounds of ACCENT_TEXT_BACKGROUNDS) {
      const name = `the amber text over ${backgrounds.join(' and ')}`;

      test(`${name} is readable`, async ({ page }) => {
        await page.goto('/plugins');
        await page.evaluate(addAccentText, { backgrounds, testId: 'accent-text' });

        await expectReadable({ text: page.getByTestId('accent-text'), name });
      });
    }

    test('the red button of a dialog keeps its color and stays readable under the mouse', async ({ page }) => {
      await signIn(page);
      await page.goto('/me/boards');
      await page.getByRole('button', { name: `Delete ${MEMBER_BOARD.name}` }).click();
      const button = page.getByRole('alertdialog').getByRole('button', { name: 'Delete board' });
      const { backgrounds: [colorAtRest] } = await button.evaluate(readTextColors);

      await button.hover();

      await expectReadable({ text: button, name: 'the red button' });
      const { backgrounds: [hoverColor] } = await button.evaluate(readTextColors);
      expect(hoverColor).toBe(colorAtRest);
    });
  });
}

test('on a phone, the category chips take the touches around their drawing', async ({ page }) => {
  await page.goto('/plugins');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();

  await expectTouchAreas(page.getByRole('dialog', { name: 'Filters' }).getByRole('group', { name: 'Category' }));
});

test('on a computer, the category chips take the clicks around their drawing', async ({ page }) => {
  await page.setViewportSize(COMPUTER_VIEWPORT);
  await page.goto('/plugins');

  await expectTouchAreas(page.getByRole('group', { name: 'Category' }));
});
