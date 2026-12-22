# Smoke test

- The Smoke test job serves the build of the frontend with `vite preview` and opens it with
  Playwright in Chromium and WebKit, 390 px wide: `/plugins`, a search for `gate`, and the page
  of each plugin of `smoke/fixtures/plugins.json`. A test fails on a sideways scroll, naming the
  elements that stick out, and on a console error, an uncaught exception or a request to another
  site. Playwright answers every `/api/` route from those fixtures and the pictures of the pedals
  with gray rectangles of their size, so the job reaches neither the live site nor MOD Devices; a
  route without a fixture answers 501 and fails the test. A failed run keeps the traces of its
  failed tests in the `smoke-test-traces` artifact for 7 days: download it, then
  `pnpm exec playwright show-trace <trace.zip>` replays a test step by step
  ([decision 0019](../decisions/0019-a-smoke-test-in-real-browsers.md)).
- The job keeps the browsers in the cache of GitHub Actions, keyed on the Playwright version of
  the lockfile, so it downloads them only when that version changes; it installs the system
  libraries of WebKit on every run, which the cache does not hold.
- To run the smoke test locally, install Chromium once with
  `pnpm exec playwright install chromium` in `pedalboards-frontend`, then run
  `pnpm run build` and `pnpm run test:smoke` there, or `pnpm build` and `pnpm test:smoke` at the
  root. It picks a free port, or the one of `SMOKE_PORT`. Outside the CI it runs Chromium alone,
  one test at a time; `CI=true pnpm run test:smoke` runs WebKit too, as the CI does, once
  `pnpm exec playwright install webkit` has installed it.
