# Since 2026: a smoke test in real browsers

[All the steps](../evolution.md)

No test opened a page in a real browser
([#192](https://github.com/AIssoufi/pedalboards/issues/192)): the frontend and the CMS run their
tests in jsdom, which has no layout, and the dev server check reads HTTP answers only. A Smoke
test job of the CI now builds the frontend and opens it with Playwright in Chromium and WebKit,
390 px wide: the plugins page, a search, and the pages of three plugins. Each test fails on a
sideways scroll, a console error, an uncaught exception or a request to another site. Playwright
answers the API from fixture plugins and draws the pictures of their pedals, so the job needs
neither the live site nor the core service.

Measured on 2026-12-08 on the `ubuntu-latest` runners of GitHub: the three CI runs before this
step, two on `master` and one on a pull request, and three runs of the CI of its pull request
([#366](https://github.com/AIssoufi/pedalboards/pull/366)), the median of each three. A job lasts
from its start to its end; the workflow, from the start of its first job to the end of its last,
without the wait in the queue; its runner time is the sum of its jobs. The tests are counted by
`CI=true pnpm test` on `e365ed15`, the base of the branch, and on the branch.

| Figure | Before (`876eb2e5`) | After |
| --- | --- | --- |
| Tests run in a real browser | 0 | 10: 5 pages in Chromium and in WebKit |
| Jobs of the CI workflow | 4 | 5 |
| Smoke test job | none | 69 s: 32 s to install the browsers, 13 s of tests |
| Longest job, Core service | 75 s | 74 s |
| CI workflow, from its first job to its last | 75 s | 75 s |
| Runner time of the CI workflow | 182 s | 236 s |
| Frontend direct dependencies | 26 (11 + 15 dev) | 27 (11 + 16 dev) |
| Tests of the frontend, all passing | 3,624 | 3,694 |
| Workspace audit advisories, critical / high / moderate / low | 0 / 0 / 0 / 0 | the same |

- The workflow takes no longer: the Smoke test job runs beside the Core service job, and ended
  before it in each of the three runs. Each run adds the 69 s of the job to the runner time; the
  medians of the sums differ by 54 s only, since the other jobs vary by about 15 s from one run
  to the next. The ticket allowed 3 minutes.
- Installing the two browsers, with the system libraries of WebKit, takes half of the job.
- The 70 new tests of the frontend are the Vitest tests of the helpers of the smoke test: the
  fixture API, the sizes of the pictures and the measure of the sideways scroll.

Decision: [0019. A smoke test of the frontend build in Chromium and WebKit](../decisions/0019-a-smoke-test-in-real-browsers.md)
