// Smoke test of the narrowest phones: the header holds on one line, with the symbol of the logo
// alone under 380 px, the menu of the account stays inside the screen, and "My pedalboards" keeps
// its cards and its import banner in the width of the screen

// Utils
import { MEMBER_BOARD, signIn } from './member.mjs';
import {
  expect, expectNoSidewaysScroll, FIXTURE_PLUGINS, test
} from './smoke-test.mjs';

/** Height of the screens of the test. */
const SCREEN_HEIGHT = 700;

/** Width of the narrowest phone. */
const NARROWEST_WIDTH = 320;

/** Widths where the logo shows its symbol alone, up to the last one. */
const SYMBOL_WIDTHS = [NARROWEST_WIDTH, 360, 379];

/** Widths where the logo shows the name of the site too, from the first one. */
const NAME_WIDTHS = [380, 390];

/** Name of the site, which screen readers read on the link of the logo at every width. */
const SITE_NAME = 'Pedalboards';

/** Widest box of a text that only screen readers read, in pixels. */
const HIDDEN_TEXT_MAX_WIDTH = 1;

/** Rounding of the layout, in pixels, that is not an overflow. */
const ROUNDING_TOLERANCE = 0.5;

/** Key of the board in the storage of the browser. */
const BOARD_STORAGE_KEY = 'pb-board';

/** Board of the browser that the account does not hold, which the banner offers to import. */
const BROWSER_BOARD = { name: 'Garage', pedals: [{ id: FIXTURE_PLUGINS[1]._id, isOn: true }] };

/** Pedalboards of the member, enough for two columns if the screen had room for them. */
const BOARDS = [
  MEMBER_BOARD,
  {
    ...MEMBER_BOARD, id: 'crunch', name: 'A crunch with a very long name', slug: 'crunch', isPublic: true
  }
];

/** Visitors that the header shows, and the control of the account that each one gets. */
const VISITORS = [
  {
    state: 'signed in',
    prepare: page => signIn({ page }),
    findControl: header => header.getByRole('button', { name: /Sam$/ })
  },
  {
    state: 'signed out',
    prepare: async () => {},
    findControl: header => header.getByRole('link', { name: 'Sign in' })
  }
];

/**
 * Checks that the logo, the menu button, the theme button and the account share one line: each one
 * starts above the end of all the others.
 *
 * @param {import('@playwright/test').Locator} header - Header of the page.
 * @returns {Promise<void>} Resolves when the check passes.
 */
const expectOneLine = async (header) => {
  const boxes = await header.locator('.site-header-content > *:visible').evaluateAll(
    elements => elements.map((element) => {
      const { top, bottom } = element.getBoundingClientRect();

      return { top, bottom };
    })
  );
  const lastTop = Math.max(...boxes.map(({ top }) => top));
  const firstBottom = Math.min(...boxes.map(({ bottom }) => bottom));

  expect(boxes, 'parts of the header').toHaveLength(4);
  expect(lastTop, 'top of the lowest part').toBeLessThan(firstBottom);
};

/**
 * Measures how far the children of an element go past the end of its content, inside its padding,
 * run in the browser. Self-contained, since Playwright sends its source to the browser.
 *
 * @param {Element} element - The element.
 * @returns {number} The width past the content, in pixels, 0 or less when all of them fit.
 */
const measureChildOverflow = (element) => {
  const contentRight = element.getBoundingClientRect().right
    - parseFloat(getComputedStyle(element).paddingRight)
    - parseFloat(getComputedStyle(element).borderRightWidth);
  const childRights = [...element.children].map(child => child.getBoundingClientRect().right);

  return Math.max(...childRights) - contentRight;
};

for (const { state, prepare, findControl } of VISITORS) {
  for (const width of [...SYMBOL_WIDTHS, ...NAME_WIDTHS]) {
    test(`${state}, the header holds on one line at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: SCREEN_HEIGHT });
      await prepare(page);
      await page.goto('/plugins');
      const header = page.getByRole('banner');
      await expect(findControl(header)).toBeVisible();

      await expectOneLine(header);
      const logo = header.getByRole('link', { name: SITE_NAME, exact: true });
      const { width: nameWidth } = await logo.getByText(SITE_NAME).boundingBox();
      if (SYMBOL_WIDTHS.includes(width)) {
        expect(nameWidth, 'width of the name').toBeLessThanOrEqual(HIDDEN_TEXT_MAX_WIDTH);
      } else {
        expect(nameWidth, 'width of the name').toBeGreaterThan(HIDDEN_TEXT_MAX_WIDTH);
      }
      await expectNoSidewaysScroll(page);
    });
  }
}

test.describe('on the narrowest phone', () => {
  test.use({ viewport: { width: NARROWEST_WIDTH, height: SCREEN_HEIGHT } });

  test('the open menu of the account stays inside the screen', async ({ page }) => {
    await signIn({ page });
    await page.goto('/plugins');
    await page.getByRole('banner').getByRole('button', { name: /Sam$/ }).click();

    const menu = page.locator('.account-menu-popup');
    await expect(menu).toBeVisible();
    await expect(menu).toBeInViewport({ ratio: 1 });
  });

  test('"My pedalboards" holds its cards, in one column, and its import banner', async ({ page }) => {
    await page.addInitScript(({ key, board }) => window.localStorage.setItem(key, JSON.stringify(board)), {
      key: BOARD_STORAGE_KEY, board: BROWSER_BOARD
    });
    await signIn({ page, boards: BOARDS });
    await page.goto('/me/boards');
    const list = page.getByRole('list', { name: 'My pedalboards' });
    const cards = list.getByRole('listitem');
    await expect(cards).toHaveCount(BOARDS.length);
    await expect(page.getByRole('button', { name: 'Not now' })).toBeVisible();

    const lefts = await cards.evaluateAll(
      elements => elements.map(element => element.getBoundingClientRect().left)
    );
    expect(new Set(lefts).size, 'columns of cards').toBe(1);
    // The padding of the page may hide a card a few pixels too wide from the sideways scroll
    expect(await list.evaluate(measureChildOverflow), 'cards past the list')
      .toBeLessThan(ROUNDING_TOLERANCE);
    expect(await page.locator('.import-banner').evaluate(measureChildOverflow), 'texts past the banner')
      .toBeLessThan(ROUNDING_TOLERANCE);
    await expectNoSidewaysScroll(page);
  });
});
