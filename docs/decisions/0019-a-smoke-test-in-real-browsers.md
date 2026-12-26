# 0019. A smoke test of the frontend build in Chromium and WebKit

- Date: 2026-12-08
- Status: Accepted, amended by [0022](0022-targeted-checks-locally-full-suites-in-the-ci.md) for
  the browsers and the workers outside the CI, and the cache of the browsers in the CI

## Context

- The tests of the frontend and the CMS run in jsdom, which has no layout and no browser engine,
  and `check:dev-server` checks HTTP answers only. No test opened a page in a real browser
  ([#192](https://github.com/AIssoufi/pedalboards/issues/192)).
- Failures that only a browser shows reached `master` unseen: the sideways scroll of the plugin
  pages on a phone, fixed by `4e3be14f` and `4168af5a`, and a stylesheet that WebKit refused
  ([#182](https://github.com/AIssoufi/pedalboards/issues/182)).
- The build calls the API on the origin of the live site (`.env.production`), and the pictures of
  the pedals come from the MOD Devices API. A test that reached them would fail with their
  outages and change with their data.
- The run time of a job counts on every pull request.

## Decision

- `pedalboards-frontend` gets `@playwright/test` and a `test:smoke` script, `playwright test`,
  configured in `playwright.config.mjs`. The tests and their helpers live in `smoke/`, and Vitest
  runs the tests of the helpers with the other tests of the frontend.
- The smoke test serves the build with `vite preview`, which answers each route with
  `index.html` as Cloudflare Pages does, on `SMOKE_PORT` or a port free when it starts, so that
  it runs beside the dev servers and the smoke tests of other worktrees.
- It runs in Chromium, in its headless shell, and in WebKit, with the desktop settings of
  Playwright and a viewport of 390 × 844 px, the width of the most common phones.
- It opens `/plugins`, searches `gate`, and opens the page of each fixture plugin. Each test
  fails when the page is wider than the viewport, naming the first elements that stick out, and
  on a console error, an uncaught exception or a request to another site.
- Playwright answers every `/api/` route, on any origin, from `smoke/fixtures/plugins.json`:
  four plugins of the seed of the core service. abGate is the one the search finds,
  GxMultiBandDelay has 24 controls and the longest label, Nekobi has the widest picture, 985 px,
  and WOV, added by [#453](https://github.com/AIssoufi/pedalboards/issues/453), is the one that
  does not run on Linux, so that each system leaves a plugin out. The pictures of these plugins
  are gray SVG rectangles of their real size. A route without a fixture answers 501, which fails
  the test, so that a new call of these pages gets its fixture.
- A Smoke test job of the CI installs the frontend alone and the two browsers with their system
  libraries, builds the frontend and runs the smoke test, beside the other jobs. It keeps the
  traces of the failed tests for 7 days.

## Alternatives considered

- **Cypress**: Playwright installs and drives WebKit as one of its own browsers, and it already
  made the measures of #182. Rejected.
- **A test against the live site or a preview deployment**: it would wait for the deploy, fail
  with the outages of the API and of MOD Devices, and change with the catalogue. The hourly live
  check already watches the live site. Rejected.
- **The core service and its seed in the job, in place of fixtures**: the Workers runtime and D1
  to start for three routes, and the build would still call the live origin. Rejected.
- **A build of its own mode, calling a local API**: it would test another build than the one
  deployed, while the interception of Playwright leaves the production build as it is. Rejected.
- **Firefox too**: a third browser to install and run in every pull request, while Chromium and
  WebKit are the engines of Chrome on Android and of Safari on iOS. Rejected.
- **The phone profiles of Playwright, such as `iPhone 13`**: their viewports differ from one
  browser to the other (390 × 664 px for the iPhone 13, 412 px wide for the Pixel 7), while the
  ticket asks for 390 px in both. Rejected for the same width and settings in both browsers.

## Consequences

- Each pull request runs one more job, of about a minute, mostly spent installing the browsers.
  It ends before the Core service job, so the workflow takes no longer (measured in
  [`docs/evolution/smoke-test-in-real-browsers.md`](../evolution/smoke-test-in-real-browsers.md)).
- `@playwright/test` is one more dev dependency of the frontend. Dependabot updates it with the
  minor and patch updates of npm, and the CI installs the browsers of the version of the lockfile.
- A new API call of these pages needs its answer in `smoke/fixture-api.mjs`, or the smoke test
  fails with a 501.
- Locally, `pnpm exec playwright install chromium webkit` installs the browsers once, in the
  cache of Playwright.
- The preview server sends none of the headers of `_headers`. Since
  [#367](https://github.com/AIssoufi/pedalboards/issues/367), Playwright gives each page of the
  site the headers that `build/_headers` sets for its path, as Cloudflare Pages does, so a
  violation of the Content Security Policy logs a console error that fails the test. The other
  files of the site come without them: the policy of a page rules what the page loads.
- The smoke test checks the catalogue, a search and the page of each fixture plugin at 390 px;
  the CMS has none. Since [#453](https://github.com/AIssoufi/pedalboards/issues/453), it also
  follows two journeys of a computer at 1440 px: each system picked beside the catalogue, and the
  shared link of four pedals with the plugins to install.
