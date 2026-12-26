# Since 2026: a data router in the admin

[All the steps](../evolution.md)

The plugin form of the admin is rebuilt to its mockup
([#265](https://github.com/AIssoufi/pedalboards/issues/265)): cards for the identity, the
description and the controls, a preview of the pedal, a field that takes a dropped picture, the
problems under their fields and a bar that saves. To ask before the owner leaves it with unsaved
changes, the admin moves from `<BrowserRouter>` to the data router of React Router 8, whose
`useBlocker` holds a navigation until a dialog answers. The old class form leaves, and Font
Awesome with it.

Measured on 2026-12-05 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, the
medians of 3 runs with the package store warm. The sizes sum the files of the build, gzipped by
`gzip -c`.

| Figure | Before (`26df31ff`) | After |
| --- | --- | --- |
| Leaving a form with changes | silent | asks, through every link and Back |
| CMS build, median of 3 | 0.52 s | 0.48 s |
| CMS JS, raw / gzipped | 377,595 / 113,336 B | 362,314 / 113,000 B |
| CMS CSS, raw / gzipped | 49,035 / 8,528 B | 33,678 / 6,664 B |
| Tests of the CMS, all passing | 461 | 759 |
| CMS test run, median of 3 | 1.47 s | 1.79 s |
| CMS direct dependencies | 24 (10 + 14 dev) | 21 (7 + 14 dev) |

Decision: [0016. A data router in the admin, to guard unsaved changes](../decisions/0016-data-router-in-the-admin.md)
