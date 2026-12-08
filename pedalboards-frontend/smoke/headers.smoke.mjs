// Smoke test of the headers of the pages: a page of the site reaches the browser with the headers
// that Cloudflare Pages adds from `_headers`, so that a violation of its Content Security Policy
// fails the other smoke tests as it would show on the live site

// Utils
import { expect, HEADERS_RULES, test } from './smoke-test.mjs';
import { findPathHeaders } from './utils.mjs';

/** Page whose headers the test reads, answered by index.html as every route of the site. */
const PAGE_PATHNAME = '/plugins';

/** Header of the enforcing Content Security Policy, in lower case as Playwright gives it. */
const POLICY_HEADER = 'content-security-policy';

test('a page reaches the browser with the headers of _headers, its policy among them', async ({ page }) => {
  const expectedHeaders = findPathHeaders({ rules: HEADERS_RULES, pathname: PAGE_PATHNAME });

  const response = await page.goto(PAGE_PATHNAME);

  expect(Object.keys(expectedHeaders), `headers of ${PAGE_PATHNAME} in _headers`)
    .toContain(POLICY_HEADER);
  expect(response.headers()).toMatchObject(expectedHeaders);
});
