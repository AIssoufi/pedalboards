// Smoke test of the longest names of plugins, authors, brands, members and pedalboards, without a
// space to break at: from the narrowest phone to a desktop, each name wraps and reads in full, in
// the pages, the dialogs, the compare tray and the toast, and never widens the page

// Constants
import {
  API_HEADERS, BOARD_STORAGE_KEY, FACETS_PATHNAME, PLUGINS_PATHNAME
} from './constants.mjs';

// Utils
import { answerApiRequest } from './fixture-api.mjs';
import { MEMBER_BOARD, signIn } from './member.mjs';
import {
  expect, expectNoSidewaysScroll, FIXTURE_PLUGINS, test
} from './smoke-test.mjs';

/** Width of the narrowest phone. */
const NARROWEST_WIDTH = 320;

/** Widths of the screens of the test: three phones and a desktop. */
const SCREEN_WIDTHS = [NARROWEST_WIDTH, 360, 390, 1280];

/** Height of the screens of the test. */
const SCREEN_HEIGHT = 800;

/** Rounding of the layout, in pixels, that is not an overflow. */
const ROUNDING_TOLERANCE = 0.5;

/** Name of the author of a plugin, 80 characters. */
const AUTHOR_NAME = 'Pedalmaker'.repeat(8);

/** Brand of a plugin, 40 characters. */
const BRAND = 'Ampbuilder'.repeat(4);

/** Name of a plugin, 40 characters. */
const PLUGIN_NAME = 'Distortion'.repeat(4);

/** Display name of a member, 50 characters, the most that the API takes. */
const MEMBER_NAME = 'Stompboxer'.repeat(5);

/** Name of a pedalboard, 60 characters, the most that the API takes. */
const BOARD_NAME = 'Soundcheck'.repeat(6);

/** Fixture plugins with the longest names, all of one category so that they pair well. */
const LONG_NAMED_PLUGINS = FIXTURE_PLUGINS.map(plugin => ({
  ...plugin,
  name: PLUGIN_NAME,
  label: PLUGIN_NAME,
  brand: BRAND,
  author: { ...plugin.author, name: AUTHOR_NAME },
  categories: ['Delay']
}));

/** Id of the plugin whose page the test opens. */
const PLUGIN_ID = LONG_NAMED_PLUGINS[0]._id;

/** Pedals of the pedalboards. */
const PEDALS = [{ id: PLUGIN_ID, isOn: true }];

/** Board of the browser with the longest name. */
const BROWSER_BOARD = { name: BOARD_NAME, pedals: PEDALS };

/** Public pedalboard with the longest names, as the API answers it. */
const PUBLIC_BOARD = {
  slug: 'long-names',
  name: BOARD_NAME,
  description: '',
  pedals: PEDALS,
  updatedAt: '2026-12-01T10:00:00.000Z',
  author: { name: MEMBER_NAME },
  otherBoards: [{ slug: 'other-board', name: BOARD_NAME, pedalCount: 2 }]
};

/** Route of the API that answers the public pedalboard. */
const PUBLIC_BOARD_API_PATHNAME = `/api/boards/${PUBLIC_BOARD.slug}`;

/** Routes of the API that answer the plugins with the longest names. */
const PLUGIN_API_PATHNAMES = [PLUGINS_PATHNAME, FACETS_PATHNAME, `/api/plugin/${PLUGIN_ID}`];

/**
 * What a visitor opens on a screen, and the names that it then shows.
 *
 * @typedef {Object} Step
 * @property {(page: import('@playwright/test').Page) => Promise<void>} [open] - Opens it, nothing
 *   for what the page shows at first.
 * @property {Array<{ selector: string, name: string }>} names - Elements that hold a name.
 */

/**
 * Screens that show the names.
 *
 * @type {Array<{
 *   screen: string,
 *   pathname: string,
 *   prepare?: (page: import('@playwright/test').Page) => Promise<void>,
 *   steps: Step[],
 *   tooWideAt?: number
 * }>}
 */
const SCREENS = [
  {
    screen: 'the catalogue',
    pathname: '/plugins',
    steps: [
      {
        names: [
          { selector: '.plugin-card-title', name: PLUGIN_NAME },
          { selector: '.plugin-card-brand', name: BRAND }
        ]
      },
      {
        open: page => page.getByRole('checkbox', { name: `Compare ${PLUGIN_NAME}` }).first().check(),
        names: [{ selector: '.compare-tray-names', name: PLUGIN_NAME }]
      }
    ]
  },
  {
    screen: 'the page of a plugin',
    pathname: `/plugin/${PLUGIN_ID}`,
    steps: [{
      names: [
        { selector: 'h1', name: PLUGIN_NAME },
        { selector: '.details-author', name: AUTHOR_NAME },
        { selector: '.related-plugin-title', name: PLUGIN_NAME },
        { selector: '.related-plugin-meta', name: BRAND }
      ]
    }]
  },
  {
    screen: 'a public pedalboard',
    pathname: `/b/${PUBLIC_BOARD.slug}`,
    steps: [{
      names: [
        { selector: 'h1', name: BOARD_NAME },
        { selector: '.board-author-name', name: MEMBER_NAME },
        { selector: '.other-boards-title', name: MEMBER_NAME },
        { selector: '.other-boards-link', name: BOARD_NAME }
      ]
    }]
  },
  {
    screen: 'the builder',
    pathname: '/board',
    prepare: page => page.addInitScript(
      ({ key, board }) => window.localStorage.setItem(key, JSON.stringify(board)),
      { key: BOARD_STORAGE_KEY, board: BROWSER_BOARD }
    ),
    steps: [
      {
        open: page => page.locator('.chain-slot-pedal').click(),
        names: [
          { selector: '.selected-pedal-name', name: PLUGIN_NAME },
          { selector: '.selected-pedal-meta', name: BRAND }
        ]
      },
      {
        open: page => page.getByRole('button', { name: 'Save board' }).click(),
        names: [{ selector: '.modal-dialog-description', name: BOARD_NAME }]
      },
      {
        open: page => page.getByRole('button', { name: 'Keep it in this browser' }).click(),
        names: [{ selector: '.board-toast-text', name: BOARD_NAME }]
      }
    ],
    // The filter of the rack ends one pixel past this screen, whatever the names: PEDAL-525
    tooWideAt: NARROWEST_WIDTH
  },
  {
    screen: 'the deletion of a pedalboard',
    pathname: '/me/boards',
    prepare: page => signIn({ page, boards: [{ ...MEMBER_BOARD, name: BOARD_NAME }] }),
    steps: [{
      open: page => page.getByRole('button', { name: `Delete ${BOARD_NAME}` }).click(),
      names: [{ selector: '.modal-dialog-title', name: BOARD_NAME }]
    }]
  }
];

/**
 * Answers the plugins and the public pedalboard with the longest names. Tried before the fixture
 * routes, which the page set first.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {Promise<void>} Resolves once the routes are set.
 */
const answerLongNames = async (page) => {
  await page.route(url => PLUGIN_API_PATHNAMES.includes(url.pathname), (route) => {
    const { status, body } = answerApiRequest({ url: route.request().url(), plugins: LONG_NAMED_PLUGINS });

    return route.fulfill({ status, headers: API_HEADERS, json: body });
  });
  await page.route(
    url => url.pathname === PUBLIC_BOARD_API_PATHNAME,
    route => route.fulfill({ headers: API_HEADERS, json: { data: PUBLIC_BOARD } })
  );
};

/**
 * Measures how far the text of an element goes past the narrowest of the blocks that hold it, up
 * to the page, run in the browser: a card or a dialog hides a text too wide, and a toast lets it
 * out, without a sideways scroll of the page. Self-contained, since Playwright sends its source to
 * the browser.
 *
 * @param {Element} element - The element.
 * @returns {number} The width past the block, in pixels, 0 or less when the text fits.
 */
const measureTextOverflow = (element) => {
  const text = document.createRange();
  text.selectNodeContents(element);
  const blockRights = [];
  for (let block = element.parentElement; block; block = block.parentElement) {
    blockRights.push(block.getBoundingClientRect().right);
  }

  return text.getBoundingClientRect().right - Math.min(...blockRights);
};

for (const { screen, pathname, prepare, steps, tooWideAt } of SCREENS) {
  for (const width of SCREEN_WIDTHS) {
    test(`${screen} wraps the longest names at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: SCREEN_HEIGHT });
      await answerLongNames(page);
      await prepare?.(page);
      await page.goto(pathname);

      for (const { open, names } of steps) {
        await open?.(page);
        for (const { selector, name } of names) {
          const element = page.locator(selector).first();
          await expect(element).toBeVisible();
          await expect(element).toContainText(name);
          expect(await element.evaluate(measureTextOverflow), `text of ${selector} past its block`)
            .toBeLessThan(ROUNDING_TOLERANCE);
        }
        if (width !== tooWideAt) await expectNoSidewaysScroll(page);
      }
    });
  }
}
