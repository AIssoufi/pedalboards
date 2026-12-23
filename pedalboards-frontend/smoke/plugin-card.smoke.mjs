// Smoke test of the controls at the foot of the cards of the plugins page, on the screens of a
// laptop: where "Add to board" and "Compare" do not fit side by side, "Compare" moves under the
// button, whose label keeps its padding, and every card of a row does so, whether its plugin is on
// the board or not, so that a click on the button never moves "Compare"

// Utils
import { expect, FIXTURE_PLUGINS, test } from './smoke-test.mjs';

/**
 * Screens where a card is too narrow for both controls on one line. At 1200 px, "Add to board"
 * would fit beside "Compare" but "On your board" would not: the button keeps the width of its
 * longer label, so the cards wrap together.
 */
const NARROW_CARD_VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 1200, height: 800 }
];

/** Screen where both controls fit on one line. */
const WIDE_CARD_VIEWPORT = { width: 1280, height: 800 };

/** Padding of the button on each side of its label, in pixels. */
const BUTTON_PADDING = 16;

/** Height of both controls, which a finger can touch, in pixels. */
const CONTROL_HEIGHT = 40;

/** Space between the button and "Compare" under it, in pixels. */
const LINE_GAP = 8;

/** Largest gap between two positions taken as equal, in pixels, for the layout rounds them. */
const LAYOUT_TOLERANCE = 0.5;

/** Plugin that the tests put on the board, whose button then reads "On your board". */
const BOARD_PLUGIN_LABEL = 'abGate';

/** Selectors of a card and of its controls. */
const SELECTORS = Object.freeze({
  card: '.plugin-card',
  actions: '.plugin-card-actions',
  button: '.plugin-card-board',
  compare: '.compare-checkbox'
});

/**
 * Controls at the foot of a card, measured from the top of the card, which a hovered card lifts
 * with its controls.
 *
 * @typedef {Object} CardControls
 * @property {string} text - Text of the button, "Add to board" or "On your board".
 * @property {number} cardHeight - Height of the card.
 * @property {number} actionsWidth - Width of the row of the controls.
 * @property {number} buttonTop - Top of the button.
 * @property {number} buttonBottom - Bottom of the button.
 * @property {number} buttonWidth - Width of the button.
 * @property {number} buttonHeight - Height of the button.
 * @property {number} labelLeftSpace - Space between the border of the button and its label, left.
 * @property {number} labelRightSpace - Space between the label and the border of the button, right.
 * @property {number} compareTop - Top of "Compare".
 * @property {number} compareLeft - Left of "Compare", from the left of the row of the controls.
 * @property {number} compareHeight - Height of "Compare".
 */

/**
 * Measures the controls of every card, run in the browser. Self-contained, since Playwright sends
 * its source to the browser.
 *
 * @param {typeof SELECTORS} selectors - Selectors of a card and of its controls.
 * @returns {Array<CardControls>} The controls of each card, in the order of the page.
 */
const measureCardControls = selectors => [...document.querySelectorAll(selectors.card)].map((card) => {
  const cardBox = card.getBoundingClientRect();
  const actionsBox = card.querySelector(selectors.actions).getBoundingClientRect();
  const button = card.querySelector(selectors.button);
  const buttonBox = button.getBoundingClientRect();
  const compareBox = card.querySelector(selectors.compare).getBoundingClientRect();
  const label = document.createRange();
  label.selectNodeContents(button);
  const labelBox = label.getBoundingClientRect();
  const { borderLeftWidth, borderRightWidth } = getComputedStyle(button);

  return {
    text: button.textContent,
    cardHeight: cardBox.height,
    actionsWidth: actionsBox.width,
    buttonTop: buttonBox.top - cardBox.top,
    buttonBottom: buttonBox.bottom - cardBox.top,
    buttonWidth: buttonBox.width,
    buttonHeight: buttonBox.height,
    labelLeftSpace: labelBox.left - buttonBox.left - parseFloat(borderLeftWidth),
    labelRightSpace: buttonBox.right - labelBox.right - parseFloat(borderRightWidth),
    compareTop: compareBox.top - cardBox.top,
    compareLeft: compareBox.left - actionsBox.left,
    compareHeight: compareBox.height
  };
});

/**
 * Reads the controls of every card, once the font of their labels has loaded.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {Promise<Array<CardControls>>} The controls of each card.
 */
const readCardControls = async (page) => {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));

  return page.evaluate(measureCardControls, SELECTORS);
};

/**
 * Tells how far apart the values of one measure are across the cards.
 *
 * @param {Object} params
 * @param {Array<CardControls>} params.cards - Controls of the cards.
 * @param {keyof CardControls} params.measure - Name of the measure.
 * @returns {number} The largest value minus the smallest one, in pixels.
 */
const measureSpread = ({ cards, measure }) => {
  const values = cards.map(card => card[measure]);

  return Math.max(...values) - Math.min(...values);
};

/**
 * Checks what every card keeps on any screen: both controls at their touch height, the label of
 * the button inside its padding, and the same layout from one card to the next.
 *
 * @param {Array<CardControls>} cards - Controls of the cards, on one row or more.
 */
const expectCardsAligned = (cards) => {
  expect(cards).toHaveLength(FIXTURE_PLUGINS.length);
  for (const card of cards) {
    const cardName = `card whose button reads "${card.text}"`;

    expect(card.buttonHeight, `height of the button, ${cardName}`).toBeCloseTo(CONTROL_HEIGHT, 0);
    expect(card.compareHeight, `height of "Compare", ${cardName}`).toBeCloseTo(CONTROL_HEIGHT, 0);
    expect(card.labelLeftSpace, `space left of the label, ${cardName}`)
      .toBeGreaterThanOrEqual(BUTTON_PADDING - LAYOUT_TOLERANCE);
    expect(card.labelRightSpace, `space right of the label, ${cardName}`)
      .toBeGreaterThanOrEqual(BUTTON_PADDING - LAYOUT_TOLERANCE);
  }
  for (const measure of ['cardHeight', 'buttonTop', 'compareTop']) {
    expect(measureSpread({ cards, measure }), `spread of ${measure} across the cards`)
      .toBeLessThanOrEqual(LAYOUT_TOLERANCE);
  }
};

/**
 * Checks that "Compare" sits under the button of every card, aligned left, and that the button
 * takes the whole width of the card.
 *
 * @param {Array<CardControls>} cards - Controls of the cards.
 */
const expectCompareUnderButton = (cards) => {
  expectCardsAligned(cards);
  for (const card of cards) {
    const cardName = `card whose button reads "${card.text}"`;

    expect(card.compareTop, `top of "Compare", ${cardName}`).toBeCloseTo(card.buttonBottom + LINE_GAP, 0);
    expect(card.compareLeft, `left of "Compare", ${cardName}`).toBeCloseTo(0, 0);
    expect(card.buttonWidth, `width of the button, ${cardName}`).toBeCloseTo(card.actionsWidth, 0);
  }
};

/**
 * Checks that "Compare" sits beside the button of every card.
 *
 * @param {Array<CardControls>} cards - Controls of the cards.
 */
const expectCompareBesideButton = (cards) => {
  expectCardsAligned(cards);
  for (const card of cards) {
    expect(card.compareTop, `top of "Compare", card whose button reads "${card.text}"`)
      .toBeCloseTo(card.buttonTop, 0);
  }
};

/**
 * Opens the plugins page and waits for the cards of every fixture plugin.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {Promise<void>} Resolves once the cards show.
 */
const openPluginsPage = async (page) => {
  await page.goto('/plugins');
  await expect(page.locator(SELECTORS.card)).toHaveCount(FIXTURE_PLUGINS.length);
};

/**
 * Puts the board plugin on the board with the button of its card.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {Promise<void>} Resolves once its button reads "On your board".
 */
const putPluginOnBoard = async (page) => {
  await page.getByRole('button', { name: `Add to board, ${BOARD_PLUGIN_LABEL}`, exact: true }).click();
  await expect(page.getByRole('button', { name: `On your board, ${BOARD_PLUGIN_LABEL}`, exact: true }))
    .toBeVisible();
};

for (const viewport of NARROW_CARD_VIEWPORTS) {
  test.describe(`at ${viewport.width} × ${viewport.height} px`, () => {
    test.use({ viewport });

    test('"Compare" sits under the button of every card, which a click leaves in place', async ({ page }) => {
      await openPluginsPage(page);
      const cardsBefore = await readCardControls(page);
      expectCompareUnderButton(cardsBefore);

      await putPluginOnBoard(page);
      const cardsAfter = await readCardControls(page);
      expectCompareUnderButton(cardsAfter);
      cardsAfter.forEach((card, index) => {
        expect(card.compareTop, `top of "Compare" after the click, card ${index + 1}`)
          .toBeCloseTo(cardsBefore[index].compareTop, 0);
      });
    });
  });
}

test.describe(`at ${WIDE_CARD_VIEWPORT.width} × ${WIDE_CARD_VIEWPORT.height} px`, () => {
  test.use({ viewport: WIDE_CARD_VIEWPORT });

  test('"Compare" sits beside the button of every card', async ({ page }) => {
    await openPluginsPage(page);
    expectCompareBesideButton(await readCardControls(page));

    await putPluginOnBoard(page);
    expectCompareBesideButton(await readCardControls(page));
  });
});
