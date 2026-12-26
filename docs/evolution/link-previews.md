# Since 2026: link previews of the public pedalboards

[All the steps](../evolution.md)

A public pedalboard gets its own page, `/b/<slug>`
([#295](https://github.com/AIssoufi/pedalboards/issues/295)). Link previews are built by robots
that do not run scripts, so the Worker of the API takes a third route, `pedalboards.issoufi.fr/b/*`:
it reads the page of the site from Pages and writes the title and the Open Graph tags of the board
into it with `HTMLRewriter`. The API reads a public board by its slug for anyone, with the display
name of its author.

Measured on 2026-12-06 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, the
medians of 3 runs with the package store warm. The bundle is the `dist/index.js` of
`pnpm run build`, gzipped by `gzip -c`, and the test run the duration that Vitest prints.

| Figure | Before (`2ea37016`) | After |
| --- | --- | --- |
| Routes of the Worker in the zone | 2 | 3, with `pedalboards.issoufi.fr/b/*` |
| Public read routes of the API | 5 | 6, with `GET /api/boards/:slug` |
| Worker bundle, raw / gzipped | 3,183,742 / 665,021 B | 3,189,368 / 666,788 B |
| Tests of the core service, all passing | 724 | 793 |
| Core service test run, median of 3 | 15.32 s | 16.46 s |
| Core service direct dependencies | 11 (3 + 8 dev) | the same |

- The bundle grows by 0.2 %: `HTMLRewriter` is part of the Workers runtime, so the page adds only
  its own code.
- The test run grows by a second, the time of three new test files in the Workers runtime.

Decision: [0018. The Worker serves the pages of the public pedalboards, for their link previews](../decisions/0018-link-previews-of-the-public-pedalboards.md)
