# Smoke test

The smoke test opens the build of the frontend in real browsers with Playwright, 390 px wide
unless a test sets a wider screen
([decision 0019](../decisions/0019-a-smoke-test-in-real-browsers.md)).

## Run it locally

1. Install Chromium once, with `pnpm exec playwright install chromium` in `pedalboards-frontend`.
2. Run `pnpm run build` and `pnpm run test:smoke` there, or `pnpm build` and `pnpm test:smoke` at
   the root.

It picks a free port, or the one of `SMOKE_PORT`. Outside the CI it runs Chromium alone, one test
at a time; `CI=true pnpm run test:smoke` runs WebKit too, as the CI does, once
`pnpm exec playwright install webkit` has installed it.

## What it checks

- It serves the build with `vite preview` and opens `/plugins`, a search for `gate`, and the page
  of each plugin of `smoke/fixtures/plugins.json`.
- At 1440 px, it picks each system beside the catalogue, and opens the shared link of four pedals
  to read the plugins to install and their official pages.
- A test fails on a sideways scroll, naming the elements that stick out, and on a console error,
  an uncaught exception or a request to another site.
- Playwright answers every `/api/` route from those fixtures and the pictures of the pedals with
  gray rectangles of their size, so the test reaches neither the live site nor MOD Devices. A
  route without a fixture answers 501 and fails the test.

## In the CI

- The Smoke test job runs it in Chromium and WebKit. A failed run keeps the traces of its failed
  tests in the `smoke-test-traces` artifact for 7 days: download it, then
  `pnpm exec playwright show-trace <trace.zip>` replays a test step by step.
- The job keeps the browsers in the cache of GitHub Actions, keyed on the Playwright version of
  the lockfile, so it downloads them only when that version changes. It installs the system
  libraries of WebKit on every run, since the cache does not hold them.
