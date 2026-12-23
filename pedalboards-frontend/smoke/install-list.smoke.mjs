// Smoke test of the list of what to install, under the chain of a pedalboard: on a phone, the link
// under the chain leads to it past the whole rack, without moving the focus back to the title, and
// its lines stack; on a wide screen, their facts line up in four columns

// Utils
import {
  expect, expectNoSidewaysScroll, FIXTURE_PLUGINS, test
} from './smoke-test.mjs';

/** Screen where the list is wide enough for its columns. */
const WIDE_VIEWPORT = { width: 1440, height: 900 };

/** Title of the list, and text of the link that leads to it. */
const LIST_TITLE = 'What to install';

/** Key of the board in the storage of the browser. */
const BOARD_STORAGE_KEY = 'pb-board';

/** Chain of every fixture plugin, whose first pedal is bypassed. */
const CHAIN = FIXTURE_PLUGINS.map(({ _id }, index) => ({ id: _id, isOn: index > 0 }));

/** Link that shares the same chain. */
const SHARED_BOARD_PATH = `/board?name=Rig&chain=${CHAIN.map(({ id, isOn }) => (isOn ? id : `${id}~off`)).join(',')}`;

/** Selectors of a line and of its facts, in the order of the columns. */
const LINE_SELECTOR = '.install-line';
const FACT_SELECTORS = ['.install-line-plugin', '.install-line-systems', '.install-line-price', '.install-line-page'];

/**
 * Measures the left and the top of the facts of each line, run in the browser. Self-contained,
 * since Playwright sends its source to the browser.
 *
 * @param {Object} params
 * @param {string} params.lineSelector - Selector of a line.
 * @param {Array<string>} params.factSelectors - Selectors of its facts.
 * @returns {Array<{ lefts: Array<number>, tops: Array<number> }>} The rounded positions of the
 *   facts of each line, in pixels.
 */
const measureFacts = ({ lineSelector, factSelectors }) => (
  [...document.querySelectorAll(lineSelector)].map((line) => {
    const boxes = factSelectors.map(selector => line.querySelector(selector).getBoundingClientRect());

    return { lefts: boxes.map(({ left }) => Math.round(left)), tops: boxes.map(({ top }) => Math.round(top)) };
  })
);

/**
 * Waits for the line of every fixture plugin, then measures their facts.
 *
 * @param {import('@playwright/test').Page} page - Page of the test.
 * @returns {ReturnType<typeof measureFacts>} The positions of the facts of each line.
 */
const readFacts = async (page) => {
  const list = page.getByRole('region', { name: LIST_TITLE });
  await expect(list.locator('.install-line-name')).toHaveText(FIXTURE_PLUGINS.map(({ label }) => label));

  return page.evaluate(measureFacts, { lineSelector: LINE_SELECTOR, factSelectors: FACT_SELECTORS });
};

test('on a phone, the link under the chain leads to the list, past the rack', async ({ page }) => {
  await page.addInitScript(({ key, board }) => window.localStorage.setItem(key, JSON.stringify(board)), {
    key: BOARD_STORAGE_KEY, board: { name: 'Rig', pedals: CHAIN }
  });
  await page.goto('/board');
  const facts = await readFacts(page);
  const title = page.getByRole('heading', { level: 2, name: LIST_TITLE });
  await expect(title).not.toBeInViewport();

  await page.getByRole('link', { name: LIST_TITLE, exact: true }).click();

  await expect(title).toBeInViewport();
  await expect(page.getByRole('heading', { level: 1 })).not.toBeFocused();
  for (const { tops: [plugin, systems, price, officialPage] } of facts) {
    expect(price).toBe(plugin);
    expect(systems).toBeGreaterThan(plugin);
    expect(officialPage).toBeGreaterThan(systems);
  }
  await expectNoSidewaysScroll(page);
});

test('on a wide screen, the list of a shared board lines up its facts in columns', async ({ page }) => {
  await page.setViewportSize(WIDE_VIEWPORT);
  await page.goto(SHARED_BOARD_PATH);
  const facts = await readFacts(page);

  const [{ lefts: firstLefts }] = facts;
  expect(firstLefts).toEqual([...new Set(firstLefts)].sort((left, right) => left - right));
  for (const { lefts, tops } of facts) {
    expect(lefts).toEqual(firstLefts);
    expect(new Set(tops).size).toBe(1);
  }
  await expect(page.getByRole('link', { name: LIST_TITLE, exact: true })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
});
