# Since 2026: the admin on Vite and React 19

[All the steps](../evolution.md)

The CMS leaves Create React App 2 for the stack of the frontend: Vite 8, Vitest 5 with Testing
Library, React 19, React Router 8, Font Awesome 7 and ESLint 9
([#263](https://github.com/AIssoufi/pedalboards/issues/263), closing
[#45](https://github.com/AIssoufi/pedalboards/issues/45)). It imports the design tokens and the
theme button of the frontend, shares its fonts, favicon and `theme-init.js`, and wears the side bar
of its redesign; its pages move as they are, on the tokens, before the next tickets rebuild them.
Its dev server starts on Node.js 26 again, and the CI lints it and checks that server. The
workspace drops the settings that Create React App needed.

Measured on 2026-12-05 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, the
medians of 3 runs with the package store warm. The sizes sum the files of the build, gzipped by
`gzip -c`.

| Figure | Before (`4500ca96`) | After |
| --- | --- | --- |
| CMS dev server on Node.js 26 | fails | starts, checked in the CI |
| CMS build, median of 3 | 4.45 s | 0.45 s |
| CMS JS, raw / gzipped | 265,615 / 79,841 B | 369,521 / 110,898 B |
| CMS CSS, raw / gzipped | 21,832 / 3,413 B | 44,318 / 7,408 B |
| Tests of the CMS, all passing | 300 (Jest 23) | 338 (Vitest 5) |
| CMS test run, median of 3 | 2.88 s | 1.20 s |
| CMS direct dependencies | 15 (11 + 4 dev) | 24 (10 + 14 dev) |
| Packages installed in the workspace | 1,809 | 555 |
| Install after deleting `node_modules`, median of 3 | 1.82 s | 1.03 s |
| Workspace audit advisories, critical / high / moderate / low | 30 / 122 / 79 / 32 | 1 / 3 / 2 / 0 |

Decision: [0015. Rebuild the admin on Vite and React 19, with the design of the site](../decisions/0015-the-admin-on-vite-and-react-19.md)
